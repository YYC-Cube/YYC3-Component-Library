/**
 * @file reminderService.test.ts
 * @description 提醒服务单元测试 — 四类提醒创建（deadline 过期守卫/dependency done 守卫/blocking/progress）· 巡检触发分发链 · start/stop 生命周期
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, reminder-service, task-store, timer
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { reminderService } from "../../services/reminderService";
import { useTaskStore, type Task } from "../../stores/taskStore";

const seedTask = (over: Partial<Task> = {}): string =>
  useTaskStore.getState().addTask({
    title: "种子任务",
    status: "todo",
    priority: "medium",
    type: "feature",
    source: "manual",
    ...over,
  });

describe("reminderService", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useTaskStore.setState({ tasks: [], reminders: [] });
    vi.spyOn(window, "dispatchEvent");
  });

  afterEach(() => {
    reminderService.stop();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /* ─── 便捷创建 ─── */
  describe("createDeadlineReminder", () => {
    it("未来截止应建 deadline 提醒（提前 24h）并挂定时器", () => {
      const taskId = seedTask();
      const due = Date.now() + 48 * 3600 * 1000;
      reminderService.createDeadlineReminder(taskId, due);
      const reminders = useTaskStore.getState().reminders;
      expect(reminders).toHaveLength(1);
      expect(reminders[0].type).toBe("deadline");
      expect(reminders[0].remindAt).toBe(due - 24 * 3600 * 1000);
      expect(reminders[0].message).toContain("24 小时");
    });

    it("提前点已过（due < 24h）应静默不建提醒（守卫分支）", () => {
      const taskId = seedTask();
      const due = Date.now() + 3600 * 1000; // 1h 后到期
      reminderService.createDeadlineReminder(taskId, due);
      expect(useTaskStore.getState().reminders).toHaveLength(0);
    });

    it("精确到点定时器应触发巡检分发 task-reminder 事件", () => {
      const taskId = seedTask();
      const due = Date.now() + 30 * 3600 * 1000; // 提前点 = 6h 后
      reminderService.createDeadlineReminder(taskId, due);

      // 提前点前 1ms：无分发
      vi.advanceTimersByTime(6 * 3600 * 1000 - 1);
      expect(window.dispatchEvent).not.toHaveBeenCalled();

      // 到提前点：巡检触发 → dispatchReminder
      vi.advanceTimersByTime(1);
      expect(window.dispatchEvent).toHaveBeenCalledTimes(1);
      const evt = (window.dispatchEvent as ReturnType<typeof vi.fn>).mock.calls[0][0] as CustomEvent;
      expect(evt.type).toBe("task-reminder");
      expect((evt.detail as { task: Task }).task.id).toBe(taskId);
    });
  });

  /* ─── createDependencyReminder ─── */
  describe("createDependencyReminder", () => {
    it("依赖未完成应建 dependency 提醒", () => {
      const depId = seedTask({ title: "依赖任务", status: "todo" });
      const taskId = seedTask({ title: "主体任务" });
      reminderService.createDependencyReminder(taskId, depId);
      const reminders = useTaskStore.getState().reminders;
      expect(reminders).toHaveLength(1);
      expect(reminders[0].type).toBe("dependency");
      expect(reminders[0].message).toContain("依赖任务");
    });

    it("依赖已 done 应静默（守卫分支）", () => {
      const depId = seedTask({ title: "已完成依赖", status: "done" });
      const taskId = seedTask();
      reminderService.createDependencyReminder(taskId, depId);
      expect(useTaskStore.getState().reminders).toHaveLength(0);
    });

    it("依赖不存在应静默（守卫分支）", () => {
      const taskId = seedTask();
      reminderService.createDependencyReminder(taskId, "ghost");
      expect(useTaskStore.getState().reminders).toHaveLength(0);
    });
  });

  /* ─── createBlockingReminder ─── */
  describe("createBlockingReminder", () => {
    it("存在阻塞任务应建 blocking 提醒", () => {
      const blockerId = seedTask({ title: "阻塞者" });
      const taskId = seedTask();
      reminderService.createBlockingReminder(taskId, blockerId);
      const reminders = useTaskStore.getState().reminders;
      expect(reminders).toHaveLength(1);
      expect(reminders[0].type).toBe("blocking");
      expect(reminders[0].message).toContain("阻塞");
    });

    it("阻塞者不存在应静默（守卫分支）", () => {
      const taskId = seedTask();
      reminderService.createBlockingReminder(taskId, "ghost");
      expect(useTaskStore.getState().reminders).toHaveLength(0);
    });
  });

  /* ─── createProgressReminder ─── */
  describe("createProgressReminder", () => {
    it("应建 progress 提醒并带百分比文案", () => {
      const taskId = seedTask();
      reminderService.createProgressReminder(taskId, 80);
      const reminders = useTaskStore.getState().reminders;
      expect(reminders).toHaveLength(1);
      expect(reminders[0].type).toBe("progress");
      expect(reminders[0].message).toContain("80%");
    });
  });

  /* ─── 巡检与生命周期 ─── */
  describe("巡检与生命周期", () => {
    it("start 后 60s 巡检周期应触发到期提醒分发", () => {
      const taskId = seedTask();
      // 直接注入一条已到期提醒
      useTaskStore.getState().addReminder({
        taskId, type: "custom", message: "到期了", remindAt: Date.now() - 1000,
      });
      // 让 triggerDueReminders 能判到期（isTriggered=false）
      reminderService.start();
      expect(window.dispatchEvent).toHaveBeenCalled();
    });

    it("stop 应可重复调用不抛（幂等分支）", () => {
      reminderService.stop();
      expect(() => reminderService.stop()).not.toThrow();
    });

    it("到期提醒关联任务不存在时只触发不入分发（task 守卫分支）", () => {
      useTaskStore.getState().addReminder({
        taskId: "ghost", type: "custom", message: "孤儿提醒", remindAt: Date.now() - 1000,
      });
      reminderService.start();
      expect(window.dispatchEvent).not.toHaveBeenCalled();
    });
  });
});
