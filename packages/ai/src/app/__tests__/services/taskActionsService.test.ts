/**
 * @file taskActionsService.test.ts
 * @description 任务快捷操作单元测试 — 四格式复制（文本/Markdown/代码注释五语言臂/标题守卫）· 分割/合并 · 双导出
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, task-actions-service, clipboard, export
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  copyTaskAsText,
  copyTaskTitle,
  copyTaskAsMarkdown,
  copyTaskAsCodeComment,
  splitTask,
  mergeTasks,
  quickCreateTask,
  exportTasksAsJSON,
  exportTasksAsMarkdown,
} from "../../services/taskActionsService";
import { useTaskStore, type Task } from "../../stores/taskStore";

const writeText = vi.fn().mockResolvedValue(undefined);

const seedTask = (over: Partial<Task> = {}): string =>
  useTaskStore.getState().addTask({
    title: "种子任务",
    status: "todo",
    priority: "high",
    type: "feature",
    source: "manual",
    ...over,
  });

describe("taskActionsService", () => {
  beforeEach(() => {
    useTaskStore.setState({ tasks: [], reminders: [] });
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    writeText.mockClear();
  });

  /* ─── 复制族 ─── */
  describe("复制族", () => {
    it("copyTaskAsText 全字段格式（描述/截止/预估/标签/子任务齐全）", async () => {
      const id = seedTask({
        title: "富任务",
        description: "详细描述",
        dueDate: new Date("2026-12-20T12:00:00").getTime(),
        estimatedHours: 6,
        tags: ["前端", "紧急"],
        subtasks: [
          { id: "s1", title: "已完成子任务", isCompleted: true, createdAt: 1 },
          { id: "s2", title: "待办子任务", isCompleted: false, createdAt: 2 },
        ],
      });
      await copyTaskAsText(id);
      const text = writeText.mock.calls[0][0] as string;
      expect(text).toContain("# 富任务");
      expect(text).toContain("## 描述");
      expect(text).toContain("## 状态");
      expect(text).toContain("## 截止日期");
      expect(text).toContain("## 预估时间");
      expect(text).toContain("前端, 紧急");
      expect(text).toContain("1. ✓ 已完成子任务");
      expect(text).toContain("2. ○ 待办子任务");
    });

    it("copyTaskTitle 只写标题", async () => {
      const id = seedTask({ title: "仅标题" });
      await copyTaskTitle(id);
      expect(writeText).toHaveBeenCalledWith("仅标题");
    });

    it("copyTaskAsMarkdown done 状态勾选 + P 级映射", async () => {
      const id = seedTask({ title: "MD 任务", status: "done", priority: "critical" });
      await copyTaskAsMarkdown(id);
      const md = writeText.mock.calls[0][0] as string;
      expect(md).toContain("- [x] MD 任务");
      expect(md).toContain("P0 critical");
    });

    it("copyTaskAsMarkdown 未完成空勾 + P2", async () => {
      const id = seedTask({ title: "未完成", status: "todo", priority: "medium" });
      await copyTaskAsMarkdown(id);
      expect(writeText.mock.calls[0][0]).toContain("- [ ] 未完成");
      expect(writeText.mock.calls[0][0]).toContain("P2 medium");
    });

    it("copyTaskAsCodeComment 五语言注释风格（|| 兜底 javascript）", async () => {
      const id = seedTask({ title: "注释任务", description: "说明", priority: "low" });
      const cases: [string, string, string][] = [
        ["typescript", "// TODO: ", ""],
        ["python", "# TODO: ", ""],
        ["html", "<!-- TODO: ", " -->"],
        ["css", "/* TODO: ", " */"],
        ["ruby", "// TODO: ", ""], // 未注册语言兜底
      ];
      for (const [lang, start, end] of cases) {
        writeText.mockClear();
        await copyTaskAsCodeComment(id, lang);
        const c = writeText.mock.calls[0][0] as string;
        expect(c.startsWith(start)).toBe(true);
        expect(c.endsWith(end)).toBe(true);
        expect(c).toContain("[low]");
      }
    });

    it("四复制函数未知 taskId 应静默（守卫分支）", async () => {
      await copyTaskAsText("ghost");
      await copyTaskTitle("ghost");
      await copyTaskAsMarkdown("ghost");
      await copyTaskAsCodeComment("ghost");
      expect(writeText).not.toHaveBeenCalled();
    });
  });

  /* ─── 分割与合并 ─── */
  describe("分割与合并", () => {
    it("splitTask 未完成子任务应升独立任务且原任务置 done", () => {
      const id = seedTask({
        title: "要分割的任务",
        estimatedHours: 9,
        tags: ["t1"],
        relatedFiles: ["/a.ts"],
        subtasks: [
          { id: "s1", title: "未完成A", isCompleted: false, createdAt: 1 },
          { id: "s2", title: "已完成B", isCompleted: true, createdAt: 2 },
          { id: "s3", title: "未完成C", isCompleted: false, createdAt: 3 },
        ],
      });
      splitTask(id);
      const tasks = useTaskStore.getState().tasks;
      const promoted = tasks.filter((t) => ["未完成A", "未完成C"].includes(t.title));
      expect(promoted).toHaveLength(2);
      expect(promoted[0].status).toBe("todo");
      expect(promoted[0].estimatedHours).toBe(3); // 9 / 3 子任务
      expect(tasks.find((t) => t.id === id)?.status).toBe("done");
    });

    it("splitTask 无子任务应静默（守卫分支）", () => {
      const id = seedTask();
      const before = useTaskStore.getState().tasks.length;
      splitTask(id);
      expect(useTaskStore.getState().tasks).toHaveLength(before);
    });

    it("splitTask 未知 taskId 静默（守卫分支）", () => {
      const before = useTaskStore.getState().tasks.length;
      splitTask("ghost");
      expect(useTaskStore.getState().tasks).toHaveLength(before);
    });

    it("mergeTasks 应合并标题/描述/优先级取最高/关联与标签去重并删原件", () => {
      const a = seedTask({ title: "甲", priority: "low", tags: ["x", "y"], relatedFiles: ["/a.ts"], estimatedHours: 2 });
      const b = seedTask({ title: "乙", priority: "critical", tags: ["y", "z"], relatedFiles: ["/a.ts", "/b.ts"], estimatedHours: 3 });
      mergeTasks([a, b]);
      const tasks = useTaskStore.getState().tasks;
      const merged = tasks.find((t) => t.title.startsWith("合并任务"));
      expect(merged).toBeDefined();
      expect(merged?.title).toContain("甲, 乙");
      expect(merged?.priority).toBe("critical"); // 取最高
      expect(merged?.tags?.sort()).toEqual(["x", "y", "z"]);
      expect(merged?.relatedFiles?.sort()).toEqual(["/a.ts", "/b.ts"]);
      expect(merged?.estimatedHours).toBe(5);
      expect(tasks.find((t) => t.id === a)).toBeUndefined();
      expect(tasks.find((t) => t.id === b)).toBeUndefined();
    });

    it("mergeTasks 少于 2 个应静默（守卫分支）", () => {
      const a = seedTask();
      const before = useTaskStore.getState().tasks.length;
      mergeTasks([a]);
      expect(useTaskStore.getState().tasks).toHaveLength(before);
      mergeTasks([]);
      expect(useTaskStore.getState().tasks).toHaveLength(before);
    });
  });

  /* ─── 快速创建与导出 ─── */
  describe("快速创建与导出", () => {
    it("quickCreateTask 默认 todo/medium/other 并返回 id", () => {
      const id = quickCreateTask("速建", "描述");
      const t = useTaskStore.getState().tasks.find((x) => x.id === id);
      expect(t?.status).toBe("todo");
      expect(t?.priority).toBe("medium");
      expect(t?.type).toBe("other");
      expect(t?.description).toBe("描述");
    });

    it("exportTasksAsJSON 应过滤归档任务", () => {
      const a = seedTask({ title: "活任务" });
      const b = seedTask({ title: "归档任务" });
      useTaskStore.getState().archiveTask(b);
      const json = JSON.parse(exportTasksAsJSON()) as { title: string }[];
      expect(json.some((t) => t.title === "活任务")).toBe(true);
      expect(json.some((t) => t.title === "归档任务")).toBe(false);
    });

    it("exportTasksAsMarkdown 应按状态分组且中文标签", () => {
      seedTask({ title: "待办1", status: "todo" });
      seedTask({ title: "进行1", status: "in-progress" });
      const md = exportTasksAsMarkdown();
      expect(md).toContain("# 任务列表");
      expect(md).toContain("## 待办 (1)");
      expect(md).toContain("## 进行中 (1)");
      expect(md).toContain("- [ ] 待办1");
    });

    it("exportTasksAsMarkdown 未知状态回退原字符串（|| 分支）", () => {
      seedTask({ title: "审核1", status: "review" });
      expect(exportTasksAsMarkdown()).toContain("## 审核中 (1)");
    });
  });
});
