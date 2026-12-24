/**
 * @file gitBridgeService.test.ts
 * @description Git 桥接服务单元测试 — Web 模拟层全 13 接口 + Tauri invoke 真实分支注入（环境检测两臂）
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, git-bridge, tauri, web-mock
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { gitBridgeService } from "../../services/gitBridgeService";

const TAURI_INVOKE = vi.fn().mockResolvedValue(undefined);

const installTauri = () => {
  (window as unknown as Record<string, unknown>).__TAURI__ = { core: { invoke: TAURI_INVOKE } };
};

describe("gitBridgeService", () => {
  beforeEach(() => {
    TAURI_INVOKE.mockReset();
    TAURI_INVOKE.mockResolvedValue(undefined);
    delete (window as unknown as Record<string, unknown>).__TAURI__;
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as unknown as Record<string, unknown>).__TAURI__;
  });

  /* ─── Web 模拟层（jsdom 无 __TAURI__ → catch 分支） ─── */
  describe("Web 模拟层", () => {
    it("getStatus 返回 6 条模拟状态", async () => {
      const status = await gitBridgeService.getStatus();
      expect(status).toHaveLength(6);
      expect(status.every((s) => ["modified", "added", "untracked"].includes(s.status))).toBe(true);
      expect(status.filter((s) => s.staged)).toHaveLength(2);
    });

    it("stageFile/unstageFile/stageAll/unstageAll/checkoutBranch/pull/push 静默完成", async () => {
      await expect(gitBridgeService.stageFile("/a.ts")).resolves.toBeUndefined();
      await expect(gitBridgeService.unstageFile("/a.ts")).resolves.toBeUndefined();
      await expect(gitBridgeService.stageAll()).resolves.toBeUndefined();
      await expect(gitBridgeService.unstageAll()).resolves.toBeUndefined();
      await expect(gitBridgeService.checkoutBranch("develop")).resolves.toBeUndefined();
      await expect(gitBridgeService.pull()).resolves.toBeUndefined();
      await expect(gitBridgeService.push()).resolves.toBeUndefined();
    });

    it("commit 返回 success + mock hash", async () => {
      const result = await gitBridgeService.commit("feat: 测试提交");
      expect(result.success).toBe(true);
      expect(result.hash).toBeTruthy();
      expect(result.message).toBe("feat: 测试提交");
    });

    it("getBranches 返回 4 分支且 main 为当前", async () => {
      const branches = await gitBridgeService.getBranches();
      expect(branches).toHaveLength(4);
      const current = branches.filter((b) => b.isCurrent);
      expect(current).toHaveLength(1);
      expect(current[0].name).toBe("main");
      expect(current[0].upstream).toBe("origin/main");
    });

    it("getLog 默认 20 上限截断 5 条、limit=2 截 2 条（缺省参分支）", async () => {
      const all = await gitBridgeService.getLog();
      expect(all).toHaveLength(5);
      const two = await gitBridgeService.getLog(2);
      expect(two).toHaveLength(2);
      expect(two[0].shortHash).toBe("a1b2c3d");
    });

    it("getDiff 返回统一 diff 形态", async () => {
      const diff = await gitBridgeService.getDiff("/src/app/App.tsx");
      expect(diff).toContain("--- a//src/app/App.tsx");
      expect(diff).toContain("+++ b/");
      expect(diff).toContain("@@");
    });

    it("getCurrentBranch 默认 main", async () => {
      expect(await gitBridgeService.getCurrentBranch()).toBe("main");
    });
  });

  /* ─── Tauri 分支（注入 __TAURI__） ─── */
  describe("Tauri invoke 分支", () => {
    it("getStatus 走 invoke('git_status') 透传结果", async () => {
      installTauri();
      TAURI_INVOKE.mockResolvedValueOnce([{ path: "a.ts", name: "a.ts", status: "modified", staged: true }]);
      const status = await gitBridgeService.getStatus();
      expect(TAURI_INVOKE).toHaveBeenCalledWith("git_status", undefined);
      expect(status).toHaveLength(1);
      expect(status[0].path).toBe("a.ts");
    });

    it("commit 走 invoke('git_commit',{message})", async () => {
      installTauri();
      TAURI_INVOKE.mockResolvedValueOnce({ success: true, hash: "tauri123" });
      const result = await gitBridgeService.commit("msg");
      expect(TAURI_INVOKE).toHaveBeenCalledWith("git_commit", { message: "msg" });
      expect(result.hash).toBe("tauri123");
    });

    it("stageFile 带 path 参数走 invoke", async () => {
      installTauri();
      await gitBridgeService.stageFile("/x.ts");
      expect(TAURI_INVOKE).toHaveBeenCalledWith("git_stage", { path: "/x.ts" });
    });

    it("checkoutBranch 带 branch 参数走 invoke", async () => {
      installTauri();
      await gitBridgeService.checkoutBranch("feat/x");
      expect(TAURI_INVOKE).toHaveBeenCalledWith("git_checkout", { branch: "feat/x" });
    });

    it("getLog 带 limit 参数走 invoke（缺省 20）", async () => {
      installTauri();
      TAURI_INVOKE.mockResolvedValueOnce([]);
      await gitBridgeService.getLog();
      expect(TAURI_INVOKE).toHaveBeenCalledWith("git_log", { limit: 20 });
    });

    it("__TAURI__ 存在但无 core.invoke 应回落 Web 模拟（嵌套守卫分支）", async () => {
      (window as unknown as Record<string, unknown>).__TAURI__ = {};
      const status = await gitBridgeService.getStatus();
      expect(status).toHaveLength(6); // 模拟数据
      expect(TAURI_INVOKE).not.toHaveBeenCalled();
    });
  });
});
