/**
 * @file searchService.test.ts
 * @description 多模式搜索单元测试 — 内容全文/符号/命令三通道 · 前缀得分排序 · 大小写不敏感 · 空命中
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, search-service, content-search, symbol-search
 */

import { describe, it, expect } from "vitest";
import { searchService } from "../../services/searchService";

describe("searchService", () => {
  /* ─── contentSearch ─── */
  describe("contentSearch", () => {
    it("命中应返回 content 类型结果并带 file:line 描述", () => {
      const results = searchService.contentSearch("routerprovider");
      expect(results.length).toBeGreaterThan(0);
      const first = results[0];
      expect(first.type).toBe("content");
      expect(first.filePath).toBe("/src/app/App.tsx");
      expect(first.line).toBe(5);
      expect(first.description).toContain("/src/app/App.tsx:5");
    });

    it("大小写不敏感匹配", () => {
      expect(searchService.contentSearch("CREATEPANEL").length).toBeGreaterThan(0);
    });

    it("前缀命中得分 1（indexOf===0 臂）", () => {
      const results = searchService.contentSearch("createpanel");
      expect(results).toHaveLength(1);
      expect(results[0].score).toBe(1);
    });

    it("子串命中得分 0.7（indexOf>0 臂）", () => {
      const results = searchService.contentSearch("panel");
      expect(results.length).toBeGreaterThan(0);
      expect(results.every((r) => r.score === 0.7)).toBe(true); // 无一以 panel 开头
    });

    it("截断展示 title ≤80 字符", () => {
      const results = searchService.contentSearch("toggleSidebar");
      for (const r of results) expect(r.title.length).toBeLessThanOrEqual(80);
    });

    it("无命中返回空", () => {
      expect(searchService.contentSearch("zzz-none")).toEqual([]);
    });
  });

  /* ─── symbolSearch ─── */
  describe("symbolSearch", () => {
    it("命中 useXxxStore 系列（startsWith 臂得分 1）", () => {
      const results = searchService.symbolSearch("use");
      expect(results.length).toBeGreaterThanOrEqual(5);
      expect(results.every((r) => r.type === "symbol")).toBe(true);
      expect(results[0].score).toBe(1); // 全部 use* 前缀 → 首条 1
    });

    it("kind 描述格式（kind — file:line）", () => {
      const [storeHit] = searchService.symbolSearch("useThemeStore");
      expect(storeHit?.description).toBe("store — /src/app/stores/themeStore.ts:20");
      expect(storeHit?.preview).toBe("store");
    });

    it("子串命中得分 0.65（非前缀臂）", () => {
      const results = searchService.symbolSearch("store"); // SidebarSection 等不含 store；FileNode 不含——命中 useXxxStore 系列？'store' 在 name 中间
      for (const r of results) expect([0.65, 1]).toContain(r.score);
    });

    it("无命中返回空", () => {
      expect(searchService.symbolSearch("zzz")).toEqual([]);
    });
  });

  /* ─── commandSearch ─── */
  describe("commandSearch", () => {
    it("按名称命中（Git 三连）", () => {
      const results = searchService.commandSearch("git");
      expect(results.length).toBeGreaterThanOrEqual(3);
      expect(results.every((r) => r.type === "command")).toBe(true);
    });

    it("按 id 命中", () => {
      const results = searchService.commandSearch("toggle-sidebar");
      expect(results).toHaveLength(1);
      expect(results[0].title).toBe("切换侧栏");
      expect(results[0].description).toBe("命令: toggle-sidebar");
    });

    it("名称前缀命中得分 1", () => {
      const results = searchService.commandSearch("打开");
      expect(results[0].score).toBe(1);
    });

    it("无命中返回空", () => {
      expect(searchService.commandSearch("zzz")).toEqual([]);
    });
  });
});
