/**
 * @file pluginStore.test.ts
 * @description 插件系统 store 单元测试 — 注册/注销生命周期/钩子注册调用过滤/存储后端/分类查询/体积统计
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, plugin-store, hooks, lifecycle, storage-backend
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { usePluginStore, registerPlugin } from "../../stores/pluginStore";
import type { PluginAPI } from "../../stores/pluginStore";

const makeAPI = (over: Partial<PluginAPI> = {}): PluginAPI => ({
  id: "test-plugin",
  name: "测试插件",
  version: "1.0.0",
  description: "单测插件",
  category: "tool",
  author: "tester",
  license: "MIT",
  ...over,
});

describe("pluginStore", () => {
  beforeEach(() => {
    // 注销测试期间注册的动态插件（预设 8 个 id 之外全部清理）
    const s = usePluginStore.getState();
    for (const p of s.plugins) {
      if (!p.id.startsWith("yyc3-")) s.unregisterPlugin(p.id);
    }
    usePluginStore.setState({
      plugins: usePluginStore.getState().plugins.filter((p) => p.id.startsWith("yyc3-")),
      registeredAPIs: new Map(
        [...usePluginStore.getState().registeredAPIs].filter(([id]) => id.startsWith("yyc3-"))
      ),
      hookRegistry: new Map(),
    });
  });

  /* ─── 预设 ─── */
  describe("预设插件", () => {
    it("应含 8 个预设且 id 唯一", () => {
      const plugins = usePluginStore.getState().plugins;
      expect(plugins).toHaveLength(8);
      expect(new Set(plugins.map((p) => p.id)).size).toBe(8);
    });

    it("存储类插件恰 2 个（sqlite+s3）且 s3 未启用", () => {
      const s = usePluginStore.getState();
      const storages = s.getStorageBackends();
      expect(storages.map((p) => p.id)).toEqual(["yyc3-local-sqlite", "yyc3-s3-backend"]);
      expect(storages.find((p) => p.id === "yyc3-s3-backend")?.enabled).toBe(false);
    });

    it("getActivePlugins 只含 enabled+active 双条件（6 个）", () => {
      expect(usePluginStore.getState().getActivePlugins()).toHaveLength(6);
    });

    it("getStats 统计 total/active/storage 与体积 MB 归一", () => {
      const stats = usePluginStore.getState().getStats();
      expect(stats.total).toBe(8);
      expect(stats.active).toBe(6);
      expect(stats.storage).toBe(2);
      expect(stats.totalSize).toMatch(/MB$/);
    });
  });

  /* ─── 注册生命周期 ─── */
  describe("注册生命周期", () => {
    it("registerPlugin 应建注册记录（active/enabled）+ API 入 Map", () => {
      const init = vi.fn();
      usePluginStore.getState().registerPlugin(makeAPI({ initialize: init }));
      const reg = usePluginStore.getState().getPlugin("test-plugin");
      expect(reg?.status).toBe("active");
      expect(reg?.enabled).toBe(true);
      expect(reg?.hasUI).toBe(false);
      expect(reg?.hasStorage).toBe(false);
      expect(reg?.hookCount).toBe(0);
      expect(usePluginStore.getState().registeredAPIs.has("test-plugin")).toBe(true);
      expect(init).toHaveBeenCalledTimes(1);
    });

    it("registerPlugin 重复 id 应幂等跳过（守卫分支）", () => {
      const s = usePluginStore.getState();
      const before = s.plugins.length;
      s.registerPlugin(makeAPI({ id: "yyc3-file-diff" }));
      expect(usePluginStore.getState().plugins).toHaveLength(before);
    });

    it("registerPlugin panels/hooks/storageBackend 三特征位", () => {
      const s = usePluginStore.getState();
      s.registerPlugin(makeAPI({
        id: "rich-plugin",
        panels: [{ id: "p1", title: "面板", render: () => null }],
        hooks: { a: () => 1, b: () => 2 },
        storageBackend: {
          type: "mem", connect: async () => {}, disconnect: async () => {},
          list: async () => [], read: async () => "", write: async () => {}, remove: async () => {},
        },
      }));
      const reg = usePluginStore.getState().getPlugin("rich-plugin");
      expect(reg?.hasUI).toBe(true);
      expect(reg?.hasStorage).toBe(true);
      expect(reg?.hookCount).toBe(2);
    });

    it("unregisterPlugin 应清注册/Map/钩子并调 destroy", () => {
      const destroy = vi.fn();
      const handler = vi.fn();
      const s = usePluginStore.getState();
      s.registerPlugin(makeAPI({ id: "lifecycle", destroy, hooks: { tick: handler } }));
      expect(usePluginStore.getState().hookRegistry.get("tick")).toHaveLength(1);

      usePluginStore.getState().unregisterPlugin("lifecycle");
      const after = usePluginStore.getState();
      expect(after.getPlugin("lifecycle")).toBeUndefined();
      expect(after.registeredAPIs.has("lifecycle")).toBe(false);
      expect(after.hookRegistry.get("tick")).toHaveLength(0);
      expect(destroy).toHaveBeenCalledTimes(1);
    });

    it("enable/disable 应翻转 enabled+status 并调 initialize/destroy", () => {
      const init = vi.fn();
      const destroy = vi.fn();
      const s = usePluginStore.getState();
      s.registerPlugin(makeAPI({ id: "toggle-me", initialize: init, destroy }));

      usePluginStore.getState().disablePlugin("toggle-me");
      let reg = usePluginStore.getState().getPlugin("toggle-me");
      expect(reg?.enabled).toBe(false);
      expect(reg?.status).toBe("inactive");
      expect(destroy).toHaveBeenCalledTimes(1);

      usePluginStore.getState().enablePlugin("toggle-me");
      reg = usePluginStore.getState().getPlugin("toggle-me");
      expect(reg?.enabled).toBe(true);
      expect(reg?.status).toBe("active");
      expect(init).toHaveBeenCalledTimes(2); // 注册时 1 次 + enable 1 次
    });

    it("updatePlugin 应改版本并置 active", () => {
      const s = usePluginStore.getState();
      s.registerPlugin(makeAPI({ id: "upd" }));
      usePluginStore.getState().disablePlugin("upd");
      usePluginStore.getState().updatePlugin("upd", "2.0.0");
      const reg = usePluginStore.getState().getPlugin("upd");
      expect(reg?.version).toBe("2.0.0");
      expect(reg?.status).toBe("active");
    });

    it("全局 registerPlugin 函数应直通 store", () => {
      registerPlugin(makeAPI({ id: "global-fn" }));
      expect(usePluginStore.getState().getPlugin("global-fn")).toBeDefined();
    });
  });

  /* ─── 钩子系统 ─── */
  describe("钩子系统", () => {
    it("callHook 应只调 enabled 插件的处理器（过滤分支）", () => {
      const s = usePluginStore.getState();
      s.registerPlugin(makeAPI({ id: "hook-on", hooks: { greet: () => "on" } }));
      s.registerPlugin(makeAPI({ id: "hook-off", hooks: { greet: () => "off" } }));
      usePluginStore.getState().disablePlugin("hook-off");

      const results = usePluginStore.getState().callHook("greet");
      expect(results).toEqual(["on"]);
    });

    it("callHook 参数透传与未知钩子空数组（|| 分支）", () => {
      const seen: unknown[] = [];
      const s = usePluginStore.getState();
      s.registerPlugin(makeAPI({ id: "args-p", hooks: { echo: (...args: unknown[]) => (seen.push(...args), args.length) } }));
      expect(usePluginStore.getState().callHook("echo", 1, "x")).toEqual([2]);
      expect(seen).toEqual([1, "x"]);
      expect(usePluginStore.getState().callHook("nobody")).toEqual([]);
    });

    it("unregisterHook 应按 pluginId 精准移除", () => {
      const s = usePluginStore.getState();
      s.registerPlugin(makeAPI({ id: "h-a", hooks: { run: () => 1 } }));
      s.registerPlugin(makeAPI({ id: "h-b", hooks: { run: () => 2 } }));
      usePluginStore.getState().unregisterHook("run", "h-a");
      expect(usePluginStore.getState().callHook("run")).toEqual([2]);
    });
  });

  /* ─── 查询 ─── */
  describe("查询", () => {
    it("getPluginsByCategory 各类目命中", () => {
      const s = usePluginStore.getState();
      expect(s.getPluginsByCategory("editor")).toHaveLength(1);
      expect(s.getPluginsByCategory("theme")).toHaveLength(1);
      expect(s.getPluginsByCategory("ai")).toHaveLength(1);
      expect(s.getPluginsByCategory("preview")).toHaveLength(1);
      expect(s.getPluginsByCategory("integration")).toHaveLength(1);
      expect(s.getPluginsByCategory("tool")).toHaveLength(1);
    });

    it("getPlugin 未知 id 返回 undefined", () => {
      expect(usePluginStore.getState().getPlugin("ghost")).toBeUndefined();
    });
  });
});
