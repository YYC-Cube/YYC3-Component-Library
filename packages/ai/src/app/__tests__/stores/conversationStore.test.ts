/**
 * @file conversationStore.test.ts
 * @description 会话状态管理单元测试 — 消息追加/流式开关/最近项目五态（active/draft/archived）
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, conversation-store, zustand, chat
 */

import { describe, it, expect, beforeEach } from "vitest";
import { useConversationStore, type Project } from "../../stores/conversationStore";

describe("conversationStore", () => {
  beforeEach(() => {
    useConversationStore.getState().clearMessages();
    useConversationStore.getState().setStreaming(false);
  });

  /* ─── 基础状态 ─── */
  describe("基础状态", () => {
    it("初始 messages 应为空", () => {
      expect(useConversationStore.getState().messages).toEqual([]);
    });

    it("初始 isStreaming 应为 false", () => {
      expect(useConversationStore.getState().isStreaming).toBe(false);
    });

    it("初始 recentProjects 应含 5 个预置项目", () => {
      const projects = useConversationStore.getState().recentProjects;
      expect(projects).toHaveLength(5);
      expect(projects.map((p) => p.id)).toEqual(["p1", "p2", "p3", "p4", "p5"]);
    });
  });

  /* ─── 消息流 ─── */
  describe("消息流", () => {
    it("addMessage 应补 id/timestamp 并追加", () => {
      useConversationStore.getState().addMessage({ role: "user", content: "你好" });
      const msgs = useConversationStore.getState().messages;
      expect(msgs).toHaveLength(1);
      expect(msgs[0].role).toBe("user");
      expect(msgs[0].content).toBe("你好");
      expect(msgs[0].id).toBeTruthy();
      expect(msgs[0].timestamp).toBeGreaterThan(0);
    });

    it("addMessage 应保留 attachments 字段", () => {
      useConversationStore
        .getState()
        .addMessage({ role: "user", content: "带附件", attachments: [{ type: "image", name: "a.png" }] });
      const msg = useConversationStore.getState().messages[0];
      expect(msg.attachments).toEqual([{ type: "image", name: "a.png" }]);
    });

    it("三条角色消息应按序追加且 id 唯一", () => {
      const roles = ["user", "assistant", "system"] as const;
      roles.forEach((role) => useConversationStore.getState().addMessage({ role, content: role }));
      const msgs = useConversationStore.getState().messages;
      expect(msgs.map((m) => m.role)).toEqual(roles);
      expect(new Set(msgs.map((m) => m.id)).size).toBe(3);
    });

    it("clearMessages 应清空消息", () => {
      useConversationStore.getState().addMessage({ role: "user", content: "x" });
      useConversationStore.getState().clearMessages();
      expect(useConversationStore.getState().messages).toEqual([]);
    });
  });

  /* ─── 流式开关 ─── */
  describe("流式开关", () => {
    it("setStreaming(true) 应开启流式", () => {
      useConversationStore.getState().setStreaming(true);
      expect(useConversationStore.getState().isStreaming).toBe(true);
    });

    it("setStreaming(false) 应关闭流式", () => {
      useConversationStore.getState().setStreaming(true);
      useConversationStore.getState().setStreaming(false);
      expect(useConversationStore.getState().isStreaming).toBe(false);
    });
  });

  /* ─── 最近项目 ─── */
  describe("最近项目", () => {
    const sample: Project[] = [
      { id: "x1", name: "Proj A", updatedAt: "2026-12-01T00:00:00Z", status: "active" },
      { id: "x2", name: "Proj B", updatedAt: "2026-12-02T00:00:00Z", status: "draft", description: "d" },
      { id: "x3", name: "Proj C", updatedAt: "2026-12-03T00:00:00Z", status: "archived", thumbnail: "t.png" },
    ];

    it("setRecentProjects 应整体替换列表", () => {
      useConversationStore.getState().setRecentProjects(sample);
      expect(useConversationStore.getState().recentProjects).toEqual(sample);
    });

    it("setRecentProjects 空数组应可置空", () => {
      useConversationStore.getState().setRecentProjects([]);
      expect(useConversationStore.getState().recentProjects).toEqual([]);
    });

    it("三种 status 枚举均合法", () => {
      useConversationStore.getState().setRecentProjects(sample);
      const statuses = useConversationStore.getState().recentProjects.map((p) => p.status);
      expect(statuses).toEqual(["active", "draft", "archived"]);
    });
  });
});
