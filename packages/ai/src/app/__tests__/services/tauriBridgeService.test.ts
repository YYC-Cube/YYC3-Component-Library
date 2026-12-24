/**
 * @file tauriBridgeService.test.ts
 * @description Tauri 桥接单元测试 — 非 Tauri 环境模拟层全桥（fs/db/window/backup/aiConfig）· 未知命令 null 兜底
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, tauri-bridge, mock, fs-db-window
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { tauriBridge } from "../../services/tauriBridgeService";

describe("tauriBridgeService（jsdom 非 Tauri 环境 → 模拟层）", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("isTauri 应为 false（jsdom 无 __TAURI__）", () => {
    expect(tauriBridge.isTauri()).toBe(false);
  });

  /* ─── fs 桥 ─── */
  describe("fs 桥", () => {
    it("getWorkspace 返回模拟路径", async () => {
      expect(await tauriBridge.fs.getWorkspace()).toBe("/Users/yyc3/Documents/YYC3-AI-Code");
    });

    it("listDir 返回 3 项含目录/文件混合", async () => {
      const entries = await tauriBridge.fs.listDir("/work");
      expect(entries).toHaveLength(3);
      expect(entries.filter((e) => e.isDir)).toHaveLength(1);
      expect(entries.find((e) => e.name === "package.json")?.size).toBe(1024);
    });

    it("readFile 返回模拟内容", async () => {
      const content = await tauriBridge.fs.readFile("/a.ts");
      expect(content).toContain("Hello YYC³");
    });

    it("写删改建/工作区切换/watch 全家布尔态", async () => {
      expect(await tauriBridge.fs.writeFile("/a.ts", "x")).toBe(true);
      expect(await tauriBridge.fs.deletePath("/a.ts")).toBe(true);
      expect(await tauriBridge.fs.renamePath("/a.ts", "/b.ts")).toBe(true);
      expect(await tauriBridge.fs.createFile("/c.ts")).toBe(true);
      expect(await tauriBridge.fs.createDirectory("/d")).toBe(true);
      expect(await tauriBridge.fs.setWorkspace("/w2")).toBe(true);
      expect(await tauriBridge.fs.watchStart("/w2")).toMatch(/^watch-\d+$/);
      expect(await tauriBridge.fs.watchStop("watch-1")).toBe(true);
      expect(await tauriBridge.fs.watchStopAll()).toBe(0);
      expect(await tauriBridge.fs.watchList()).toEqual([]);
    });
  });

  /* ─── db 桥 ─── */
  describe("db 桥", () => {
    it("detectEngines 三引擎含运行态", async () => {
      const engines = await tauriBridge.db.detectEngines();
      expect(engines.map((e) => e.type)).toEqual(["postgres", "mysql", "redis"]);
      expect(engines.filter((e) => e.isRunning)).toHaveLength(2);
    });

    it("registerConnection 返回 conn- 前缀 id", async () => {
      expect(await tauriBridge.db.registerConnection({ host: "h" })).toMatch(/^conn-\d+$/);
    });

    it("testConnection 成功臂含延迟与版本", async () => {
      const r = await tauriBridge.db.testConnection("conn-1");
      expect(r.success).toBe(true);
      expect(r.latency).toBe(12);
      expect(r.version).toBe("16.2");
    });

    it("execQuery 返回两列两行", async () => {
      const r = await tauriBridge.db.execQuery("conn-1", "SELECT * FROM t", { limit: 10 });
      expect(r.columns.map((c) => c.name)).toEqual(["id", "name"]);
      expect(r.rows).toHaveLength(2);
      expect(r.rowCount).toBe(2);
      expect(r.duration).toBe(5);
    });

    it("schemas/tables/columns 三查询", async () => {
      expect(await tauriBridge.db.listSchemas("c1")).toEqual(["public", "information_schema"]);
      const tables = await tauriBridge.db.listTables("c1", "public");
      expect(tables.map((t) => t.name)).toEqual(["users", "projects"]);
      const cols = await tauriBridge.db.getColumns("c1", "public", "users");
      expect(cols.filter((c) => c.isPrimaryKey)).toHaveLength(1);
      expect(cols).toHaveLength(3);
    });

    it("redis 四接口（exec/pipeline/subscribe/publish/stream）", async () => {
      const exec = await tauriBridge.db.redisExec("PING");
      expect(exec.resultType).toBe("string");
      expect(exec.value).toBe("OK");
      const pipe = await tauriBridge.db.redisPipeline([{ command: "SET a b" }, { command: "GET a" }]);
      expect(pipe.results).toHaveLength(2);
      const sub = await tauriBridge.db.redisSubscribe(["ch"]);
      expect(sub[0].msgType).toBe("subscribe");
      const pub = await tauriBridge.db.redisPublish("ch", "hello");
      expect(pub.intValue).toBe(1);
      expect(await tauriBridge.db.redisSubscribeStream()).toMatch(/^mock-sub-\d+$/);
    });

    it("closeConnection true", async () => {
      expect(await tauriBridge.db.closeConnection("c1")).toBe(true);
    });
  });

  /* ─── window 桥 ─── */
  describe("window 桥", () => {
    it("create 返回 win- id + success", async () => {
      const r = await tauriBridge.window.create({ title: "新窗" });
      expect(r.success).toBe(true);
      expect(r.id).toMatch(/^win-\d+$/);
    });

    it("close/focus/setSize/setPosition 布尔态 + getAll 单窗", async () => {
      expect(await tauriBridge.window.close("win-1")).toBe(true);
      expect(await tauriBridge.window.focus("win-1")).toBe(true);
      expect(await tauriBridge.window.setSize("win-1", 800, 600)).toBe(true);
      expect(await tauriBridge.window.setPosition("win-1", 10, 20)).toBe(true);
      const wins = await tauriBridge.window.getAll();
      expect(wins).toHaveLength(1);
      expect(wins[0].focused).toBe(true);
    });
  });

  /* ─── backup / aiConfig 桥 ─── */
  describe("backup / aiConfig 桥", () => {
    it("dump/restore true", async () => {
      expect(await tauriBridge.backup.dump("c1", "/tmp/d.sql")).toBe(true);
      expect(await tauriBridge.backup.restore("c1", "/tmp/d.sql")).toBe(true);
    });

    it("aiConfig 三接口（JSON 配置/保存/加密键）", async () => {
      const cfg = await tauriBridge.aiConfig.getConfig();
      expect(() => JSON.parse(cfg)).not.toThrow();
      expect(await tauriBridge.aiConfig.saveConfig(cfg)).toBe(true);
      expect(await tauriBridge.aiConfig.getEncryptionKey()).toBe("yyc3-dev-key-0000000000000000");
    });
  });
});
