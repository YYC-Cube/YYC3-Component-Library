/**
 * @file quickActionsService.test.ts
 * @description 一键操作服务层单元测试 — executeAction 17 动作 switch 全臂 + 空选区守卫 + 未知动作 default 臂 + 剪贴板降级 + HTML 转义
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, quick-actions-service, execute-action, clipboard
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { executeAction } from "../../services/quickActionsService";
import {
  useQuickActionsStore,
  type ActionContext,
} from "../../stores/quickActionsStore";

const writeText = vi.fn().mockResolvedValue(undefined);

const ctx: ActionContext = {
  selection: { text: "const a=1;<b>&'", startLine: 1, endLine: 1 },
  file: { path: "/src/a.ts", name: "a.ts", language: "typescript", content: "" },
};

describe("quickActionsService.executeAction", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    useQuickActionsStore.setState({
      currentExecution: null,
      executionHistory: [],
      clipboardHistory: [],
      isResultPanelOpen: false,
      resultContent: null,
      resultTitle: null,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const run = (type: Parameters<typeof executeAction>[0], params?: Record<string, string>) => {
    const p = executeAction(type, ctx, params);
    return vi.advanceTimersByTimeAsync(1300).then(() => p);
  };

  /* ─── 执行生命周期 ─── */
  describe("执行生命周期", () => {
    it("成功路径应归档 success 并返回结果", async () => {
      const result = await run("format");
      const hist = useQuickActionsStore.getState().executionHistory;
      expect(useQuickActionsStore.getState().currentExecution).toBeNull();
      expect(hist).toHaveLength(1);
      expect(hist[0].status).toBe("success");
      expect(result).toBe("const a=1;<b>&'"); // trimEnd 后不变
    });

    it("空选区应 failExecution 归档 error 并抛错（守卫分支）", async () => {
      const emptyCtx: ActionContext = { selection: { text: "" } };
      const p = executeAction("format", emptyCtx);
      await expect(p).rejects.toThrow("No code selected");
      const hist = useQuickActionsStore.getState().executionHistory;
      expect(hist).toHaveLength(1);
      expect(hist[0].status).toBe("error");
      expect(hist[0].error).toBe("No code selected");
    });

    it("未知动作应走 default 臂抛错并归档 error", async () => {
      const p = executeAction("no-such-action" as never, ctx);
      await expect(p).rejects.toThrow("Unknown action type");
      expect(useQuickActionsStore.getState().executionHistory[0].status).toBe("error");
    });
  });

  /* ─── 代码操作臂 ─── */
  describe("代码操作臂", () => {
    it("copy 应写剪贴板并入剪贴板历史", async () => {
      await run("copy");
      expect(writeText).toHaveBeenCalledWith("const a=1;<b>&'");
      const clip = useQuickActionsStore.getState().clipboardHistory;
      expect(clip).toHaveLength(1);
      expect(clip[0].type).toBe("code");
      expect(clip[0].sourceFile).toBe("/src/a.ts");
    });

    it("copy-markdown 应生成代码围栏（language || text 兜底）", async () => {
      await run("copy-markdown");
      expect(writeText.mock.calls[0][0]).toContain("```typescript");
      const md = writeText.mock.calls[0][0] as string;
      expect(md.startsWith("```typescript\n")).toBe(true);
      expect(md.endsWith("\n```")).toBe(true);
      expect(useQuickActionsStore.getState().clipboardHistory[0].format).toBe("markdown");
    });

    it("copy-html 应转义 HTML 实体（&<>\"' 五实体）", async () => {
      const ctxQuote: ActionContext = {
        selection: { text: 'const s="<b>&\'x' },
        file: { path: "/s.ts", name: "s.ts", language: "typescript", content: "" },
      };
      const p = executeAction("copy-html", ctxQuote);
      await vi.advanceTimersByTimeAsync(10);
      await p;
      const html = writeText.mock.calls[0][0] as string;
      expect(html).toContain("language-typescript");
      expect(html).toContain("&amp;");
      expect(html).toContain("&lt;b&gt;");
      expect(html).toContain("&quot;");
      expect(html).toContain("&#39;");
      expect(useQuickActionsStore.getState().clipboardHistory[0].format).toBe("html");
    });

    it("format 应修剪各行尾随空白（尾空行保留——trimEnd 语义）", async () => {
      const ctxWs: ActionContext = { selection: { text: "a  \nb\t\n" } };
      const p = executeAction("format", ctxWs);
      await vi.advanceTimersByTimeAsync(10);
      expect(await p).toBe("a\nb\n"); // 每行仅 trimEnd，末尾空行成 ""
    });

    it("refactor/optimize 两个 AI 臂返回模拟响应", async () => {
      const refactor = await run("refactor");
      expect(refactor).toContain("[AI Response]");
      const optimize = await run("optimize");
      expect(optimize).toContain("模拟响应");
    });
  });

  /* ─── AI 辅助五臂 ─── */
  describe("AI 辅助五臂", () => {
    it("explain/comment/find-issues/test-generate/document-generate 全臂出模拟响应", async () => {
      for (const t of ["explain", "comment", "find-issues", "test-generate", "document-generate"] as const) {
        const result = await run(t);
        expect(result).toContain("[AI Response]");
      }
    });
  });

  /* ─── 文本四臂 ─── */
  describe("文本四臂", () => {
    it("translate/rewrite/expand/correct 全臂出模拟响应", async () => {
      for (const t of ["translate", "rewrite", "expand", "correct"] as const) {
        const result = await run(t);
        expect(result).toContain("[AI Response]");
      }
    });

    it("translate params.targetLang 透传（params 分支）", async () => {
      const result = await run("translate", { targetLang: "ja" });
      expect(result).toContain("[AI Response]");
    });

    it("文本臂空选区报 No text selected（不同守卫文案）", async () => {
      const p = executeAction("translate", { selection: { text: "" } });
      await expect(p).rejects.toThrow("No text selected");
    });
  });

  /* ─── 文档两臂 ─── */
  describe("文档两臂", () => {
    it("summarize/convert 全臂出模拟响应", async () => {
      expect(await run("summarize")).toContain("[AI Response]");
      expect(await run("convert", { toFormat: "html" })).toContain("[AI Response]");
    });
  });

  /* ─── 剪贴板降级 ─── */
  describe("剪贴板降级", () => {
    it("clipboard.writeText 抛错应走 textarea+execCommand 降级臂", async () => {
      const execCommand = vi.fn();
      (document as unknown as Record<string, unknown>).execCommand = execCommand;
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
        configurable: true,
      });
      await run("copy");
      expect(execCommand).toHaveBeenCalledWith("copy");
      // 降级 textarea 应被移除
      expect(document.querySelectorAll("textarea")).toHaveLength(0);
      delete (document as unknown as Record<string, unknown>).execCommand;
    });
  });
});
