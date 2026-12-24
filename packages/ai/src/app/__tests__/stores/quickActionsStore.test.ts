/**
 * @file quickActionsStore.test.ts
 * @description 智能一键操作 store 单元测试 — 工具栏/执行生命周期（processing→success|error）/剪贴板历史环窗/结果面板
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, quick-actions-store, clipboard, execution
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  useQuickActionsStore,
  ACTION_DEFINITIONS,
} from "../../stores/quickActionsStore";
import type { ActionContext } from "../../stores/quickActionsStore";

const ctx: ActionContext = {
  selection: { text: "const a = 1;", startLine: 1, endLine: 1 },
  file: { path: "/src/a.ts", name: "a.ts", language: "typescript", content: "const a = 1;" },
  editor: { cursorPosition: { line: 1, column: 13 } },
};

describe("quickActionsStore", () => {
  beforeEach(() => {
    // persist 中间件会在同文件测试间 rehydrate，测试前显式复位执行态
    // （history 无专用清空 action，用 setState 复位到初始形态，不动源码）
    useQuickActionsStore.setState({
      isToolbarVisible: false,
      toolbarPosition: { x: 0, y: 0 },
      activeGroup: "all",
      context: null,
      currentExecution: null,
      executionHistory: [],
      clipboardHistory: [],
      isClipboardPanelOpen: false,
      resultContent: null,
      resultTitle: null,
      isResultPanelOpen: false,
    });
  });

  /* ─── 预置操作定义 ─── */
  describe("ACTION_DEFINITIONS", () => {
    it("应含 17 条预置操作且 id 唯一", () => {
      expect(ACTION_DEFINITIONS.length).toBe(17);
      expect(new Set(ACTION_DEFINITIONS.map((a) => a.id)).size).toBe(17);
    });

    it("四组操作均有定义（code/ai/text/document）", () => {
      const groups = new Set(ACTION_DEFINITIONS.map((a) => a.group));
      expect(groups).toEqual(new Set(["code", "ai", "text", "document"]));
    });

    it("复制三件套 requiresAI=false，其余组均 requiresAI=true", () => {
      const nonAI = ACTION_DEFINITIONS.filter((a) => !a.requiresAI);
      expect(nonAI.map((a) => a.id).sort()).toEqual(["copy-code", "copy-html", "copy-markdown", "format-code"]);
    });
  });

  /* ─── 工具栏与上下文 ─── */
  describe("工具栏与上下文", () => {
    it("showToolbar 应记录位置与上下文并置可见", () => {
      useQuickActionsStore.getState().showToolbar({ x: 10, y: 20 }, ctx);
      const s = useQuickActionsStore.getState();
      expect(s.isToolbarVisible).toBe(true);
      expect(s.toolbarPosition).toEqual({ x: 10, y: 20 });
      expect(s.context?.selection.text).toBe("const a = 1;");
    });

    it("hideToolbar 只隐工具栏保留上下文", () => {
      useQuickActionsStore.getState().showToolbar({ x: 0, y: 0 }, ctx);
      useQuickActionsStore.getState().hideToolbar();
      const s = useQuickActionsStore.getState();
      expect(s.isToolbarVisible).toBe(false);
      expect(s.context).not.toBeNull();
    });

    it("setActiveGroup 支持五值枚举", () => {
      const s = useQuickActionsStore.getState();
      for (const g of ["code", "document", "text", "ai", "all"] as const) {
        s.setActiveGroup(g);
        expect(useQuickActionsStore.getState().activeGroup).toBe(g);
      }
    });

    it("setContext(null) 应清上下文", () => {
      useQuickActionsStore.getState().setContext(ctx);
      useQuickActionsStore.getState().setContext(null);
      expect(useQuickActionsStore.getState().context).toBeNull();
    });
  });

  /* ─── 执行生命周期 ─── */
  describe("执行生命周期", () => {
    it("startExecution 应置 processing 并返回唯一 id", () => {
      const id1 = useQuickActionsStore.getState().startExecution("format", "code-1");
      const id2 = useQuickActionsStore.getState().startExecution("explain", "code-2");
      expect(id1).not.toBe(id2);
      expect(useQuickActionsStore.getState().currentExecution?.status).toBe("processing");
      expect(useQuickActionsStore.getState().currentExecution?.actionType).toBe("explain");
    });

    it("completeExecution 匹配 id 应归档 success（含 duration）并清 current", () => {
      const id = useQuickActionsStore.getState().startExecution("copy", "input");
      useQuickActionsStore.getState().completeExecution(id, "done");
      const s = useQuickActionsStore.getState();
      expect(s.currentExecution).toBeNull();
      expect(s.executionHistory).toHaveLength(1);
      expect(s.executionHistory[0].status).toBe("success");
      expect(s.executionHistory[0].result).toBe("done");
      expect(typeof s.executionHistory[0].duration).toBe("number");
    });

    it("completeExecution id 不匹配应不归档（守卫分支）", () => {
      useQuickActionsStore.getState().startExecution("copy", "input");
      useQuickActionsStore.getState().completeExecution("wrong-id", "nope");
      const s = useQuickActionsStore.getState();
      expect(s.currentExecution).not.toBeNull();
      expect(s.executionHistory).toHaveLength(0);
    });

    it("failExecution 匹配 id 应归档 error（含 error 文本）", () => {
      const id = useQuickActionsStore.getState().startExecution("refactor", "input");
      useQuickActionsStore.getState().failExecution(id, "boom");
      const s = useQuickActionsStore.getState();
      expect(s.currentExecution).toBeNull();
      expect(s.executionHistory[0].status).toBe("error");
      expect(s.executionHistory[0].error).toBe("boom");
    });

    it("failExecution id 不匹配应不归档", () => {
      useQuickActionsStore.getState().startExecution("copy", "x");
      useQuickActionsStore.getState().failExecution("other", "e");
      expect(useQuickActionsStore.getState().executionHistory).toHaveLength(0);
    });
  });

  /* ─── 剪贴板历史 ─── */
  describe("剪贴板历史", () => {
    it("addClipboardItem 应补 id/copiedAt/size 且新项在前", () => {
      const s = useQuickActionsStore.getState();
      s.addClipboardItem({ content: "abc", type: "code", language: "ts" });
      s.addClipboardItem({ content: "de", type: "text" });
      const hist = useQuickActionsStore.getState().clipboardHistory;
      expect(hist).toHaveLength(2);
      expect(hist[0].content).toBe("de");
      expect(hist[0].size).toBe(2);
      expect(hist[1].size).toBe(3);
      expect(hist[1].language).toBe("ts");
    });

    it("addClipboardItem 超过 50 条应环窗", () => {
      const s = useQuickActionsStore.getState();
      for (let i = 0; i < 52; i++) s.addClipboardItem({ content: `item-${i}`, type: "text" });
      const hist = useQuickActionsStore.getState().clipboardHistory;
      expect(hist).toHaveLength(50);
      expect(hist[0].content).toBe("item-51");
    });

    it("removeClipboardItem 应按 id 移除", () => {
      const s = useQuickActionsStore.getState();
      s.addClipboardItem({ content: "keep", type: "text" });
      s.addClipboardItem({ content: "drop", type: "text" });
      const dropId = useQuickActionsStore.getState().clipboardHistory[0].id;
      s.removeClipboardItem(dropId);
      const hist = useQuickActionsStore.getState().clipboardHistory;
      expect(hist).toHaveLength(1);
      expect(hist[0].content).toBe("keep");
    });

    it("toggleClipboardPanel 应在开/关间切换", () => {
      const s = useQuickActionsStore.getState();
      s.toggleClipboardPanel();
      expect(useQuickActionsStore.getState().isClipboardPanelOpen).toBe(true);
      s.toggleClipboardPanel();
      expect(useQuickActionsStore.getState().isClipboardPanelOpen).toBe(false);
    });

    it("三种剪贴板类型枚举（text/code/image）", () => {
      const s = useQuickActionsStore.getState();
      (["text", "code", "image"] as const).forEach((type) =>
        s.addClipboardItem({ content: "x", type })
      );
      expect(useQuickActionsStore.getState().clipboardHistory.map((c) => c.type)).toEqual([
        "image",
        "code",
        "text",
      ]);
    });
  });

  /* ─── 结果面板 ─── */
  describe("结果面板", () => {
    it("showResult 应置标题+内容并开面板", () => {
      useQuickActionsStore.getState().showResult("格式化", "<formatted>");
      const s = useQuickActionsStore.getState();
      expect(s.isResultPanelOpen).toBe(true);
      expect(s.resultTitle).toBe("格式化");
      expect(s.resultContent).toBe("<formatted>");
    });

    it("hideResult 应清空并关面板", () => {
      useQuickActionsStore.getState().showResult("t", "c");
      useQuickActionsStore.getState().hideResult();
      const s = useQuickActionsStore.getState();
      expect(s.isResultPanelOpen).toBe(false);
      expect(s.resultContent).toBeNull();
      expect(s.resultTitle).toBeNull();
    });
  });
});
