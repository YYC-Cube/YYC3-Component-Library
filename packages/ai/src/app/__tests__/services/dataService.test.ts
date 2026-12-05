/**
 * @file dataService.test.ts
 * @description 数据持久化服务单元测试 — 偏好读写合并 · 搜索日志环窗/最近/热度 · 进度 Map · 事件 500 环窗 · 收藏 toggle 两态 · 坏 JSON 容错
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, data-service, localstorage, repository
 */

import { describe, it, expect, beforeEach } from "vitest";
import { dataService, getSessionId } from "../../services/DataService";

describe("dataService（LocalStorageRepository）", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  /* ─── 用户偏好 ─── */
  describe("用户偏好", () => {
    it("默认偏好 dark/zh/hero/未完成引导", () => {
      const prefs = dataService.getUserPreferences();
      expect(prefs).toEqual({
        theme: "dark",
        language: "zh",
        lastVisitedSection: "hero",
        onboardingComplete: false,
      });
    });

    it("saveUserPreferences 部分合并", () => {
      dataService.saveUserPreferences({ theme: "light", onboardingComplete: true });
      const prefs = dataService.getUserPreferences();
      expect(prefs.theme).toBe("light");
      expect(prefs.onboardingComplete).toBe(true);
      expect(prefs.language).toBe("zh"); // 未覆盖保留
    });
  });

  /* ─── 搜索日志 ─── */
  describe("搜索日志", () => {
    const log = (q: string, resultsCount = 0) =>
      dataService.logSearch({ query: q, resultsCount, category: null, clickedId: null, userId: null, sessionId: getSessionId() });

    it("logSearch 落盘且 getRecentSearches 去重倒序（缺省 limit=5）", () => {
      log("react"); log("zustand"); log("react");
      const recent = dataService.getRecentSearches();
      expect(recent).toEqual(["react", "zustand"]);
      expect(recent.length).toBeLessThanOrEqual(5);
    });

    it("getRecentSearches 自定义 limit", () => {
      log("a"); log("b"); log("c");
      expect(dataService.getRecentSearches(2)).toEqual(["c", "b"]);
    });

    it("getTrendingSearches 按频次排序", () => {
      log("hot"); log("hot"); log("hot");
      log("warm"); log("warm");
      log("cold");
      expect(dataService.getTrendingSearches()[0]).toBe("hot");
      expect(dataService.getTrendingSearches().slice(0, 3)).toEqual(["hot", "warm", "cold"]);
    });

    it("日志环窗 200 条", () => {
      for (let i = 0; i < 205; i++) log(`q${i}`);
      const raw = JSON.parse(localStorage.getItem("yyc3_search_logs") ?? "[]") as unknown[];
      expect(raw).toHaveLength(200);
    });
  });

  /* ─── 学习进度 ─── */
  describe("学习进度", () => {
    it("saveProgress/getProgress Map 存取", () => {
      dataService.saveProgress("node-1", 80);
      dataService.saveProgress("node-2", 40);
      const progress = dataService.getProgress();
      expect(progress.get("node-1")).toBe(80);
      expect(progress.size).toBe(2);
    });

    it("saveProgress 同节点覆盖", () => {
      dataService.saveProgress("n", 10);
      dataService.saveProgress("n", 90);
      expect(dataService.getProgress().get("n")).toBe(90);
    });

    it("空进度返回空 Map", () => {
      expect(dataService.getProgress().size).toBe(0);
    });
  });

  /* ─── 分析事件 ─── */
  describe("分析事件", () => {
    it("trackEvent 落盘补 id/createdAt/sessionId", () => {
      dataService.trackEvent({ eventType: "page_view", eventData: { p: 1 }, userId: null, sessionId: "s1", pageSection: "hero" });
      const events = JSON.parse(localStorage.getItem("yyc3_analytics") ?? "[]") as { id: string; createdAt: string; sessionId: string }[];
      expect(events).toHaveLength(1);
      expect(events[0].id).toBeTruthy();
      expect(events[0].createdAt).toBeTruthy();
      expect(events[0].sessionId).toBe("s1");
    });

    it("事件环窗 500 条", () => {
      for (let i = 0; i < 505; i++) {
        dataService.trackEvent({ eventType: "e", eventData: {}, userId: null, sessionId: "s", pageSection: "x" });
      }
      const events = JSON.parse(localStorage.getItem("yyc3_analytics") ?? "[]") as unknown[];
      expect(events).toHaveLength(500);
    });
  });

  /* ─── 收藏 ─── */
  describe("收藏", () => {
    it("toggleFavorite 两态翻转（加入 true → 移除 false）", () => {
      expect(dataService.toggleFavorite("c1")).toBe(true);
      expect(dataService.getFavorites()).toEqual(["c1"]);
      expect(dataService.toggleFavorite("c1")).toBe(false);
      expect(dataService.getFavorites()).toEqual([]);
    });

    it("多课程并存", () => {
      dataService.toggleFavorite("a");
      dataService.toggleFavorite("b");
      expect(dataService.getFavorites().sort()).toEqual(["a", "b"]);
    });
  });

  /* ─── 容错 ─── */
  describe("容错（safeGet 坏 JSON 臂）", () => {
    it("坏 JSON 应回落默认偏好不抛", () => {
      localStorage.setItem("yyc3_user_prefs", "{broken");
      expect(dataService.getUserPreferences().theme).toBe("dark");
    });

    it("坏 JSON 搜索日志按空数组处理", () => {
      localStorage.setItem("yyc3_search_logs", "{{{");
      expect(dataService.getRecentSearches()).toEqual([]);
    });
  });

  /* ─── 会话 ID ─── */
  describe("getSessionId", () => {
    it("首次生成并写入 sessionStorage，再次取同值", () => {
      const sid1 = getSessionId();
      expect(sid1).toBeTruthy();
      const sid2 = getSessionId();
      expect(sid2).toBe(sid1);
      expect(sessionStorage.getItem("yyc3_session_id")).toBe(sid1);
    });
  });
});
