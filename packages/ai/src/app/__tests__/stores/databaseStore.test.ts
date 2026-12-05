/**
 * @file databaseStore.test.ts
 * @description 数据库管理 store 单元测试 — 连接增删改连断/引擎探测/表浏览/SQL 五类语句分发/查询历史环窗
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, database-store, sql-console, connection
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { useDatabaseStore } from "../../stores/databaseStore";

describe("databaseStore", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 复位（persist rehydrate 只持久化 connections/queryHistory）
    useDatabaseStore.setState({
      connections: [
        {
          id: "conn-1", name: "本地 PostgreSQL", type: "postgresql",
          host: "localhost", port: 5432, username: "postgres", password: "",
          database: "yyc3_dev", ssl: false, color: "#00ff87", isConnected: false,
        },
        {
          id: "conn-2", name: "本地 Redis", type: "redis",
          host: "localhost", port: 6379, username: "", password: "",
          database: "0", ssl: false, color: "#ff6b6b", isConnected: false,
        },
      ],
      activeConnectionId: null,
      tables: [],
      selectedTable: null,
      queryText: "SELECT * FROM users LIMIT 10;",
      queryResult: null,
      queryHistory: [],
      isExecuting: false,
      detectedEngines: [],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /* ─── 引擎探测 ─── */
  describe("detectEngines", () => {
    it("应挂三引擎（postgresql/mysql/redis）含端口与状态", () => {
      useDatabaseStore.getState().detectEngines();
      const engines = useDatabaseStore.getState().detectedEngines;
      expect(engines.map((e) => e.type)).toEqual(["postgresql", "mysql", "redis"]);
      expect(engines.find((e) => e.type === "postgresql")?.defaultPort).toBe(5432);
      expect(engines.filter((e) => e.status === "running")).toHaveLength(2);
      expect(engines.find((e) => e.status === "stopped")?.type).toBe("mysql");
    });
  });

  /* ─── 连接管理 ─── */
  describe("连接管理", () => {
    it("addConnection 应补 id/颜色/isConnected=false", () => {
      useDatabaseStore.getState().addConnection({
        name: "远程 PG", type: "postgresql", host: "10.0.0.9", port: 5432,
        username: "admin", password: "secret", database: "prod", ssl: true,
      });
      const conns = useDatabaseStore.getState().connections;
      expect(conns).toHaveLength(3);
      const added = conns[2];
      expect(added.id).toContain("conn-");
      expect(added.isConnected).toBe(false);
      expect(added.color).toMatch(/^#/);
      expect(added.ssl).toBe(true);
    });

    it("editConnection 应按 id 整体替换", () => {
      const conn = { ...useDatabaseStore.getState().connections[0], name: "改名", port: 6543 };
      useDatabaseStore.getState().editConnection(conn);
      const edited = useDatabaseStore.getState().connections.find((c) => c.id === "conn-1");
      expect(edited?.name).toBe("改名");
      expect(edited?.port).toBe(6543);
    });

    it("removeConnection 应移除且是活跃连接时清 active（守卫分支）", () => {
      useDatabaseStore.setState({ activeConnectionId: "conn-1" });
      useDatabaseStore.getState().removeConnection("conn-1");
      const s = useDatabaseStore.getState();
      expect(s.connections).toHaveLength(1);
      expect(s.activeConnectionId).toBeNull();
    });

    it("removeConnection 非活跃连接应保留 activeId", () => {
      useDatabaseStore.setState({ activeConnectionId: "conn-2" });
      useDatabaseStore.getState().removeConnection("conn-1");
      expect(useDatabaseStore.getState().activeConnectionId).toBe("conn-2");
    });

    it("connectTo 应置 isConnected+lastConnectedAt 并自动载表", async () => {
      useDatabaseStore.getState().connectTo("conn-1");
      await vi.advanceTimersByTimeAsync(1100);
      const s = useDatabaseStore.getState();
      expect(s.connections.find((c) => c.id === "conn-1")?.isConnected).toBe(true);
      expect(s.activeConnectionId).toBe("conn-1");
      expect(s.tables.length).toBeGreaterThan(0);
    });

    it("disconnect 应断开且是活跃连接时清表", () => {
      useDatabaseStore.setState({ activeConnectionId: "conn-1", tables: [{ name: "t", schema: "public", rowCount: 1, size: "1 B", columns: [] }] });
      useDatabaseStore.getState().disconnect("conn-1");
      const s = useDatabaseStore.getState();
      expect(s.connections.find((c) => c.id === "conn-1")?.isConnected).toBe(false);
      expect(s.activeConnectionId).toBeNull();
      expect(s.tables).toEqual([]);
    });

    it("testConnection 返回布尔（随机成功臂）", async () => {
      const p = useDatabaseStore.getState().testConnection("conn-1");
      await vi.advanceTimersByTimeAsync(900);
      expect(typeof await p).toBe("boolean");
    });
  });

  /* ─── 表浏览 ─── */
  describe("表浏览", () => {
    it("loadTables 应载 5 张模拟表", () => {
      useDatabaseStore.getState().loadTables();
      expect(useDatabaseStore.getState().tables).toHaveLength(5);
    });

    it("selectTable 支持 null 分支", () => {
      useDatabaseStore.getState().selectTable("users");
      expect(useDatabaseStore.getState().selectedTable).toBe("users");
      useDatabaseStore.getState().selectTable(null);
      expect(useDatabaseStore.getState().selectedTable).toBeNull();
    });

    it("getTableColumns 已知表返回列、未知表返回空（|| 分支）", () => {
      useDatabaseStore.getState().loadTables();
      const cols = useDatabaseStore.getState().getTableColumns("users");
      expect(cols.length).toBeGreaterThan(0);
      expect(cols.every((c) => typeof c.nullable === "boolean")).toBe(true);
      expect(useDatabaseStore.getState().getTableColumns("ghost")).toEqual([]);
    });
  });

  /* ─── SQL 控制台 ─── */
  describe("SQL 控制台", () => {
    it("setQueryText 应更新查询文本", () => {
      useDatabaseStore.getState().setQueryText("SELECT 1;");
      expect(useDatabaseStore.getState().queryText).toBe("SELECT 1;");
    });

    it("executeQuery 空查询应直接返回不进执行态（守卫分支）", async () => {
      useDatabaseStore.getState().setQueryText("   ");
      await useDatabaseStore.getState().executeQuery();
      const s = useDatabaseStore.getState();
      expect(s.isExecuting).toBe(false);
      expect(s.queryResult).toBeNull();
      expect(s.queryHistory).toHaveLength(0);
    });

    const sqlCases: [string, (r: { affectedRows?: number; rowCount: number; error?: string }) => void][] = [
      ["SELECT * FROM users;", (r) => expect(r.rowCount).toBe(5)],
      ["INSERT INTO users VALUES(1);", (r) => expect(r.affectedRows).toBe(1)],
      ["UPDATE users SET is_active=true;", (r) => expect(r.affectedRows).toBe(3)],
      ["DELETE FROM users WHERE id=1;", (r) => expect(r.affectedRows).toBe(1)],
      ["CREATE TABLE t(id int);", (r) => expect(r.rowCount).toBe(0)],
      ["VACUUM;", (r) => expect(r.error).toBeUndefined()],
    ];

    sqlCases.forEach(([sql, assert]) => {
      it(`executeQuery「${sql.split(" ")[0]}」分发臂`, async () => {
        useDatabaseStore.getState().setQueryText(sql);
        const p = useDatabaseStore.getState().executeQuery();
        await vi.advanceTimersByTimeAsync(600);
        await p;
        const result = useDatabaseStore.getState().queryResult;
        expect(result).not.toBeNull();
        assert(result!);
        expect(useDatabaseStore.getState().isExecuting).toBe(false);
        expect(useDatabaseStore.getState().queryHistory).toHaveLength(1);
      });
    });

    it("executeQuery 历史环窗 100 条且最新在前", async () => {
      const s = useDatabaseStore.getState();
      for (let i = 0; i < 102; i++) {
        s.setQueryText(`SELECT ${i};`);
        const p = s.executeQuery();
        await vi.advanceTimersByTimeAsync(600);
        await p;
      }
      const hist = useDatabaseStore.getState().queryHistory;
      expect(hist).toHaveLength(100);
      expect(hist[0].sql).toBe("SELECT 101;");
    });

    it("clearResult / clearHistory 应分别清空", () => {
      useDatabaseStore.setState({
        queryResult: { columns: [], rows: [], rowCount: 0, executionTime: 1 },
        queryHistory: [{ id: "h1", connectionId: "", sql: "SELECT 1;", timestamp: 1, executionTime: 1, rowCount: 0, success: true }],
      });
      useDatabaseStore.getState().clearResult();
      useDatabaseStore.getState().clearHistory();
      const s = useDatabaseStore.getState();
      expect(s.queryResult).toBeNull();
      expect(s.queryHistory).toEqual([]);
    });
  });

  /* ─── 备份恢复 ─── */
  describe("备份恢复", () => {
    it("dumpDatabase 应返回 /tmp 落点路径", async () => {
      const p = useDatabaseStore.getState().dumpDatabase("conn-1");
      await vi.advanceTimersByTimeAsync(1600);
      const path = await p;
      expect(path).toMatch(/^\/tmp\/yyc3_dump_\d+\.sql$/);
    });

    it("restoreDatabase 应可完成不抛错", async () => {
      const p = useDatabaseStore.getState().restoreDatabase("conn-1", "/tmp/yyc3_dump_1.sql");
      await vi.advanceTimersByTimeAsync(2100);
      await expect(p).resolves.toBeUndefined();
    });
  });
});
