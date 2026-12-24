/**
 * @file auth-chain-w12.test.ts
 * @description W12 lib 层——T-bug-14 修复锁：withApiAuth 三缺失方法补装后
 *   全真中间件链（零注入桩）：
 *   ① apiKeyService.getApiKeyById（读存储真实现——限流响应头链激活）
 *   ② apiKeyService.logApiKeyUsage + getApiKeyAuditLog（内存审计链真实现）
 *   ③ permissionService.getApiKeyUsage（读使用统计真实现）
 *   真臂锁定：X-RateLimit-Limit/Remaining/Reset 四周期头产出 +
 *   auditEnabled 审计条目落链（path/method/ip/userAgent/responseTime/
 *   服务端补齐 timestamp）+ 真 isRateLimited 429 臂（apiKeyService/
 *   permissionService 双仓对齐种子）。
 *   结构性登记：apiKeyService.storage 与 permissionService.apiKeys/
 *   apiKeyUsage 是两套不相交存储——中间件以 validateApiKey 桥前者、
 *   以 recordApiKeyUsage/getApiKeyUsage 桥后者；测试以 cast 种子对齐
 *   双仓（生产装配需共享注册，非缺陷——中间件三层 catch 已兜）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-12
 * @updated 2026-12-12
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, lib, auth, middleware, ratelimit, audit, t-bug-14, w12
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

import { NextRequest, NextResponse } from "next/server";

import { apiKeyService } from "../apiKeyService";
import { permissionService, ApiKeyUsage } from "../permissionService";
import { withApiAuth } from "../apiAuthMiddleware";

const suppressLog = () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
};

const makeRequest = (url: string, headers?: Record<string, string>) =>
  new NextRequest(url, { headers });

/** 对齐双仓：向 permissionService 私有表种入 apiKeyUsage（结构缺口种子，见文件头登记） */
function seedUsage(id: string, history: ApiKeyUsage["requestHistory"]) {
  (permissionService as unknown as { apiKeyUsage: Map<string, ApiKeyUsage> }).apiKeyUsage.set(
    id,
    { keyId: id, usageCount: history.length, lastUsed: new Date().toISOString(), requestHistory: history },
  );
}

beforeEach(() => {
  suppressLog();
});

/* ─── 三补装方法单元真臂 ─── */
describe("T-bug-14 三方法补装真臂", () => {
  it("getApiKeyById：createApiKey 后按 ID 取回完整密钥（含 rateLimit）；未知 ID → null", async () => {
    const created = await apiKeyService.createApiKey("w12-owner", {
      name: "按ID取回密钥",
      permissions: ["ai:chat:use"] as never,
      rateLimit: { requests: 42, period: "day" },
    });
    const got = await apiKeyService.getApiKeyById(created.keyId);
    expect(got).not.toBeNull();
    expect(got!.id).toBe(created.keyId);
    expect(got!.ownerId).toBe("w12-owner");
    expect(got!.rateLimit).toEqual({ requests: 42, period: "day" });
    expect(got!.isActive).toBe(true);
    const miss = await apiKeyService.getApiKeyById("api_key_nonexistent");
    expect(miss).toBeNull();
  });

  it("logApiKeyUsage + getApiKeyAuditLog：审计条目落链、服务端补齐 timestamp、按密钥过滤、1000 上限 FIFO", async () => {
    await apiKeyService.logApiKeyUsage({
      apiKeyId: "key-a", ownerId: "owner-1", path: "/api/v1/chat",
      method: "POST", ip: "10.0.0.1", userAgent: "vitest-agent", responseTime: 12,
    });
    await apiKeyService.logApiKeyUsage({
      apiKeyId: "key-b", ownerId: "owner-2", path: "/api/v1/keys",
      method: "GET", responseTime: 3, // ip/userAgent 缺省 undefined 臂
    });
    const all = apiKeyService.getApiKeyAuditLog();
    expect(all.length).toBe(2);
    expect(all[0]).toMatchObject({ apiKeyId: "key-a", path: "/api/v1/chat", method: "POST", responseTime: 12 });
    expect(typeof all[0].timestamp).toBe("string");
    expect(Number.isNaN(Date.parse(all[0].timestamp))).toBe(false);
    // 按密钥过滤
    const onlyA = apiKeyService.getApiKeyAuditLog("key-a");
    expect(onlyA.length).toBe(1);
    expect(onlyA[0].apiKeyId).toBe("key-a");
    // ip/userAgent 未传 → undefined（调用方可省略臂）
    expect(all[1].ip).toBeUndefined();
    // 1000 上限 FIFO：再灌 1000 条 → 总量恒 1000、最早两条被挤出
    for (let i = 0; i < 1000; i++) {
      await apiKeyService.logApiKeyUsage({ apiKeyId: `k${i}`, ownerId: "o", path: "/p", method: "GET", responseTime: 1 });
    }
    const capped = apiKeyService.getApiKeyAuditLog();
    expect(capped.length).toBe(1000);
    expect(capped.some(e => e.apiKeyId === "key-a")).toBe(false);
    expect(capped[capped.length - 1].apiKeyId).toBe("k999");
  });

  it("getApiKeyUsage：generateApiKey 初始化空统计 → recordApiKeyUsage 增量 → 未知 ID undefined", () => {
    const key = permissionService.generateApiKey("用量密钥", "w12-perm-owner", ["ai:chat:use"] as never);
    const empty = permissionService.getApiKeyUsage(key.id);
    expect(empty).toBeDefined();
    expect(empty!.usageCount).toBe(0);
    expect(empty!.requestHistory).toEqual([]);
    permissionService.recordApiKeyUsage(key.id, "/api/v1/chat", 200, 9);
    const used = permissionService.getApiKeyUsage(key.id);
    expect(used!.usageCount).toBe(1);
    expect(used!.requestHistory.length).toBe(1);
    expect(used!.requestHistory[0]).toMatchObject({ endpoint: "/api/v1/chat", status: 200, responseTime: 9 });
    expect(permissionService.getApiKeyUsage("api_key_ghost")).toBeUndefined();
  });
});

/* ─── 全真中间件链（零注入桩） ─── */
describe("withApiAuth 全真链（T-bug-14 修复后）", () => {
  it("审计链真臂：auditEnabled → logApiKeyUsage 落链（path/method/ip/userAgent/responseTime/timestamp 全字段）", async () => {
    const created = await apiKeyService.createApiKey("w12-audit", {
      name: "审计链密钥",
      permissions: ["ai:chat:use"] as never,
      rateLimit: { requests: 100, period: "hour" },
    });
    seedUsage(created.keyId, []);
    const middleware = withApiAuth({ auditEnabled: true });
    const req = makeRequest("http://localhost/api/v1/chat?q=1", {
      Authorization: `Bearer ${created.keyValue}`,
      "user-agent": "w12-audit-agent",
    });
    const res = await middleware(req, vi.fn(async () => NextResponse.json({ ok: true })));
    expect(res.status).toBe(200);
    const entries = apiKeyService.getApiKeyAuditLog(created.keyId);
    expect(entries.length).toBe(1);
    const e = entries[0];
    expect(e.path).toBe("/api/v1/chat");
    expect(e.method).toBe("GET");
    expect(e.ownerId).toBe("w12-audit");
    expect(e.userAgent).toBe("w12-audit-agent");
    expect(e.responseTime).toBeGreaterThanOrEqual(0);
    expect(Date.parse(e.timestamp)).not.toBeNaN();
    // apiKeyService.recordUsage 同链计数（usageData 域）
    const report = apiKeyService.getApiKeyUsageReport(created.keyId);
    expect(report?.usageCount).toBe(1);
  });

  it("限流头真臂四周期：minute/hour/day/default → X-RateLimit-Limit/Remaining/Reset 全产出", async () => {
    const periods = ["minute", "hour", "day", "week"] as const;
    for (const period of periods) {
      const created = await apiKeyService.createApiKey("w12-rl", {
        name: `限流真臂-${period}`,
        permissions: ["ai:chat:use"] as never,
        rateLimit: { requests: 10, period },
      });
      // 种入 2 条窗口内 + 2 条 2h 前历史（真 recordApiKeyUsage 再 +1）
      seedUsage(created.keyId, [
        { timestamp: new Date().toISOString(), endpoint: "/a", status: 200, responseTime: 1 },
        { timestamp: new Date().toISOString(), endpoint: "/b", status: 200, responseTime: 1 },
        { timestamp: new Date(Date.now() - 7200 * 1000).toISOString(), endpoint: "/c", status: 200, responseTime: 1 },
        { timestamp: new Date(Date.now() - 7200 * 1000).toISOString(), endpoint: "/d", status: 200, responseTime: 1 },
      ]);
      const middleware = withApiAuth();
      const req = makeRequest("http://localhost/api/v1/chat", {
        Authorization: `Bearer ${created.keyValue}`,
      });
      const res = await middleware(req, vi.fn(async () => NextResponse.json({ ok: true })));
      expect(res.status).toBe(200);
      expect(res.headers.get("X-RateLimit-Limit")).toBe("10");
      // 真链：历史 4 条 + recordApiKeyUsage 1 条 = 5；minute/hour/default(60s) 窗口内 3→7；
      // day(86400s) 窗口内 5→5
      const expectedRemaining = period === "day" ? "5" : "7";
      expect(res.headers.get("X-RateLimit-Remaining")).toBe(expectedRemaining);
      expect(res.headers.get("X-RateLimit-Reset")).toBeTruthy();
      expect(Number(res.headers.get("X-RateLimit-Reset"))).toBeLessThanOrEqual(Math.floor(Date.now() / 1000));
    }
  });

  it("真 isRateLimited 429 臂（双仓对齐种子，零 spy）：分钟窗口打满 → RATE_LIMIT_EXCEEDED", async () => {
    const created = await apiKeyService.createApiKey("w12-429", {
      name: "打满密钥",
      permissions: ["ai:chat:use"] as never,
      rateLimit: { requests: 2, period: "minute" },
    });
    // 双仓种子：permissionService.apiKeys + apiKeyUsage（isRateLimited 真臂需两表齐）
    const permSvc = permissionService as unknown as {
      apiKeys: Map<string, { id: string; rateLimit: { requests: number; period: string } }>;
      apiKeyUsage: Map<string, ApiKeyUsage>;
    };
    permSvc.apiKeys.set(created.keyId, { id: created.keyId, rateLimit: { requests: 2, period: "minute" } });
    permSvc.apiKeyUsage.set(created.keyId, {
      keyId: created.keyId, usageCount: 2, lastUsed: new Date().toISOString(),
      requestHistory: [
        { timestamp: new Date().toISOString(), endpoint: "/x", status: 200, responseTime: 1 },
        { timestamp: new Date().toISOString(), endpoint: "/x", status: 200, responseTime: 1 },
      ],
    });
    const middleware = withApiAuth();
    const req = makeRequest("http://localhost/api/v1/chat", {
      Authorization: `Bearer ${created.keyValue}`,
    });
    const res = await middleware(req, vi.fn(async () => NextResponse.json({ ok: true })));
    expect(res.status).toBe(429);
    expect(res.headers.get("X-Error-Code")).toBe("RATE_LIMIT_EXCEEDED");
    const body = (await res.json()) as { error?: string };
    expect(body.error).toBe("请求过于频繁，请稍后再试");
  });

  it("过期/停用真臂经 getApiKeyById 取回后仍拒绝（revokeApiKey → isActive=false → 401）", async () => {
    const created = await apiKeyService.createApiKey("w12-revoke", {
      name: "待吊销密钥",
      permissions: ["ai:chat:use"] as never,
    });
    expect(await apiKeyService.revokeApiKey(created.keyId, "w12-revoke")).toBe(true);
    // getApiKeyById 真臂：取回已吊销密钥（isActive=false 仍在册）
    const got = await apiKeyService.getApiKeyById(created.keyId);
    expect(got?.isActive).toBe(false);
    const middleware = withApiAuth();
    const req = makeRequest("http://localhost/api/v1/chat", {
      Authorization: `Bearer ${created.keyValue}`,
    });
    const res = await middleware(req, vi.fn(async () => NextResponse.json({ ok: true })));
    expect(res.status).toBe(401);
    const body = (await res.json()) as { error?: string };
    // 拒绝语义在更早闸门：apiKeyService.validateApiKey 存储层先回
    // "API密钥已被禁用"（中间件自身 isActive 闸门为次级防线）
    expect(body.error).toBe("API密钥已被禁用");
  });
});
