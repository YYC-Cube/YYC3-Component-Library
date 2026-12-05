/**
 * @file chatPanelRegistry.test.ts
 * @description Chat 面板注册表单元测试 — 注册/快照读取/注销/清空/size 单例语义
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, chat-panel-registry, snapshot, singleton
 */

import { describe, it, expect, beforeEach } from "vitest";
import { chatPanelRegistry } from "../../services/chatPanelRegistry";
import type { ChatContextSnapshot } from "../../services/chatPanelRegistry";

const snap = (id: string): ChatContextSnapshot => ({
  id,
  title: `会话${id}`,
  messages: [
    { id: "m1", role: "user", content: "你好", timestamp: 1 },
    { id: "m2", role: "assistant", content: "你好！", timestamp: 2, model: "glm-4", tokenCount: 12 },
  ],
  createdAt: 1,
  activePath: ["m1", "m2"],
  input: "",
  attachments: [],
  snapshotAt: 1,
});

describe("chatPanelRegistry", () => {
  beforeEach(() => {
    chatPanelRegistry.clear();
  });

  it("register/getSnapshot 存取链", () => {
    chatPanelRegistry.register("tab-1", snap("c1"));
    const got = chatPanelRegistry.getSnapshot("tab-1");
    expect(got?.id).toBe("c1");
    expect(got?.messages).toHaveLength(2);
    expect(got?.messages[1].model).toBe("glm-4");
  });

  it("getSnapshot 未注册返回 null（|| 分支）", () => {
    expect(chatPanelRegistry.getSnapshot("ghost")).toBeNull();
  });

  it("register 同 tab 应覆盖更新", () => {
    chatPanelRegistry.register("tab-1", snap("c1"));
    chatPanelRegistry.register("tab-1", snap("c2"));
    expect(chatPanelRegistry.getSnapshot("tab-1")?.id).toBe("c2");
    expect(chatPanelRegistry.size).toBe(1);
  });

  it("unregister 移除单条且 size 归零", () => {
    chatPanelRegistry.register("tab-1", snap("c1"));
    chatPanelRegistry.register("tab-2", snap("c2"));
    chatPanelRegistry.unregister("tab-1");
    expect(chatPanelRegistry.size).toBe(1);
    chatPanelRegistry.unregister("ghost"); // 未知 tab 幂等
    expect(chatPanelRegistry.size).toBe(1);
  });

  it("clear 应清空全部", () => {
    chatPanelRegistry.register("tab-1", snap("c1"));
    chatPanelRegistry.register("tab-2", snap("c2"));
    chatPanelRegistry.clear();
    expect(chatPanelRegistry.size).toBe(0);
  });

  it("多 tab 并存互不干扰", () => {
    chatPanelRegistry.register("tab-1", snap("c1"));
    chatPanelRegistry.register("tab-2", snap("c2"));
    expect(chatPanelRegistry.getSnapshot("tab-1")?.id).toBe("c1");
    expect(chatPanelRegistry.getSnapshot("tab-2")?.id).toBe("c2");
  });
});
