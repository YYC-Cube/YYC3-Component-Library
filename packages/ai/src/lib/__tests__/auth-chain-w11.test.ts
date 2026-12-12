/**
 * @file auth-chain-w11.test.ts
 * @description W11 lib 层续采——apiAuthMiddleware withApiAuth 中间件全链
 *   （401/403/429 三拒绝臂 + 成功透传 + 限流头 minute/hour/day/default 四周期
 *   + 审计链 + 三层容错 catch 臂）+ requirePermissions 装饰器四臂
 *   + toolService 余量（getToolsByCategory/searchTools）
 * T-bug-14 登记（W11 时登记不修，W12 已修复）：withApiAuth 引用
 *   apiKeyService.getApiKeyById / logApiKeyUsage 两不存在方法——限流头
 *   与审计链生产环境恒静默失败（catch 吞 TypeError）。W11 以方法注入
 *   驱动臂路径；W12 补装三方法真实现（本文件注入桩保留作回归对照，
 *   真臂锁定见 auth-chain-w12.test.ts）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-12
 * @updated 2026-12-12
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, lib, auth, middleware, ratelimit, audit, w11
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import { NextRequest, NextResponse } from "next/server";

import { apiKeyService } from "../apiKeyService";
import { permissionService } from "../permissionService";
import {
  withApiAuth,
  requirePermissions,
  getSecurityHeaders,
} from "../apiAuthMiddleware";
import { ToolService } from "../toolService";

const suppressLog = () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
};

const makeRequest = (url: string, headers?: Record<string, string>) =>
  new NextRequest(url, { headers });

/** 注入 apiKeyService 缺失的两个方法（T-bug-14 服务缺口登记） */
function injectMissingServiceMethods() {
  const svc = apiKeyService as unknown as Record<string, unknown>;
  svc.getApiKeyById = vi.fn(async (id: string) => {
    const keys = await apiKeyService.getUserApiKeys("__any__").catch(() => []);
    void keys;
    return null;
  });
  svc.logApiKeyUsage = vi.fn(async () => undefined);
  return svc;
}

beforeEach(() => {
  suppressLog();
});

afterEach(() => {
  vi.restoreAllMocks();
  delete (apiKeyService as unknown as Record<string, unknown>).getApiKeyById;
  delete (apiKeyService as unknown as Record<string, unknown>).logApiKeyUsage;
  delete (permissionService as unknown as Record<string, unknown>).getApiKeyUsage;
});

/* ─── withApiAuth 中间件全链 ─── */
describe("withApiAuth 中间件全链", () => {
  it("未认证 → 401 + WWW-Authenticate + X-Error-Code AUTH_REQUIRED + 全套安全头", async () => {
    const middleware = withApiAuth();
    const req = makeRequest("http://localhost/api/v1/secure");
    const next = vi.fn(async () => NextResponse.json({ ok: true }));
    const res = await middleware(req, next);
    expect(res.status).toBe(401);
    expect(res.headers.get("WWW-Authenticate")).toBe("Bearer");
    expect(res.headers.get("X-Error-Code")).toBe("AUTH_REQUIRED");
    // 安全头（addSecurityHeaders）
    expect(res.headers.get("X-XSS-Protection")).toBe("1; mode=block");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    // next 未被调用
    expect(next).not.toHaveBeenCalled();
    const body = (await res.json()) as { error?: string };
    expect(body.error).toBe("缺少API密钥");
  });

  it("权限不足 → 403 + PERMISSION_DENIED", async () => {
    const created = await apiKeyService.createApiKey("w11-owner", {
      name: "权限不足密钥",
      permissions: ["ai:chat:use"] as never,
    });
    const middleware = withApiAuth({ requiredPermissions: ["admin:api:manage"] });
    const req = makeRequest("http://localhost/api/v1/admin", {
      Authorization: `Bearer ${created.keyValue}`,
    });
    const next = vi.fn(async () => NextResponse.json({ ok: true }));
    const res = await middleware(req, next);
    expect(res.status).toBe(403);
    expect(res.headers.get("X-Error-Code")).toBe("PERMISSION_DENIED");
    expect(next).not.toHaveBeenCalled();
  });

  it("限流 → 429 + RATE_LIMIT_EXCEEDED（isRateLimited spy 真臂）", async () => {
    const created = await apiKeyService.createApiKey("w11-limited", {
      name: "限流密钥",
      permissions: ["ai:chat:use"] as never,
    });
    vi.spyOn(permissionService, "isRateLimited").mockReturnValue(true);
    const middleware = withApiAuth();
    const req = makeRequest("http://localhost/api/v1/chat", {
      Authorization: `Bearer ${created.keyValue}`,
    });
    const res = await middleware(req, vi.fn(async () => NextResponse.json({})));
    expect(res.status).toBe(429);
    expect(res.headers.get("X-Error-Code")).toBe("RATE_LIMIT_EXCEEDED");
  });

  it("成功透传：auth 挂载于原请求 + next 调用 + 响应回写 + 安全头", async () => {
    injectMissingServiceMethods();
    const created = await apiKeyService.createApiKey("w11-ok", {
      name: "成功链密钥",
      permissions: ["ai:chat:use", "storage:local:read"] as never,
      rateLimit: { requests: 100, period: "hour" },
    });
    const middleware = withApiAuth();
    const req = makeRequest("http://localhost/api/v1/chat", {
      Authorization: `Bearer ${created.keyValue}`,
    });
    // 注意：apiAuthMiddleware.ts:272 `await next()` 不传参——auth 挂载在原 req 上
    const next = vi.fn(async () => NextResponse.json({ ok: true }, { status: 200 }));
    const res = await middleware(req, next);
    expect(res.status).toBe(200);
    expect(next).toHaveBeenCalledTimes(1);
    // auth 结果挂载（原 req）
    expect((req as unknown as { auth?: { authenticated: boolean; apiKeyId?: string } }).auth)
      .toMatchObject({ authenticated: true, apiKeyId: created.keyId });
    // 响应回写
    expect(res.headers.get("X-Api-Key-Id")).toBe(created.keyId);
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
  });

  it("限流响应头：rateLimit 四周期（minute/hour/day/default）X-RateLimit-Remaining/Reset", async () => {
    injectMissingServiceMethods();
    const svc = apiKeyService as unknown as Record<string, unknown>;
    const periods: Array<"minute" | "hour" | "day" | "week"> = ["minute", "hour", "day", "week"];
    for (const period of periods) {
      const created = await apiKeyService.createApiKey(`w11-rl-${period}`, {
        name: `限流头密钥-${period}`,
        permissions: ["ai:chat:use"] as never,
        rateLimit: { requests: 10, period },
      });
      // 注入 getApiKeyById 返回带 rateLimit 的密钥
      svc.getApiKeyById = vi.fn(async () => ({
        id: created.keyId,
        ownerId: "w11-rl",
        rateLimit: { requests: 10, period },
      }));
      // 注入 permissionService.getApiKeyUsage（T-bug-14 第三缺失方法）
      (permissionService as unknown as Record<string, unknown>).getApiKeyUsage = vi.fn(() => ({
        apiKeyId: created.keyId,
        requestHistory: [
          { timestamp: new Date().toISOString(), endpoint: "/x", statusCode: 200, responseTime: 5 },
          { timestamp: new Date(Date.now() - 7200 * 1000).toISOString(), endpoint: "/y", statusCode: 200, responseTime: 5 },
        ],
      }));
      const middleware = withApiAuth();
      const req = makeRequest("http://localhost/api/v1/chat", {
        Authorization: `Bearer ${created.keyValue}`,
      });
      const res = await middleware(req, vi.fn(async () => NextResponse.json({ ok: true })));
      expect(res.status).toBe(200);
      expect(res.headers.get("X-RateLimit-Limit")).toBe("10");
      // 窗口内命中数随周期变化：minute/hour(3600s)→1 条→9；day(86400s)→2 条→8；
      // week→default 分支回落 minute→9
      const expectedRemaining = period === "day" ? "8" : "9";
      expect(res.headers.get("X-RateLimit-Remaining")).toBe(expectedRemaining);
      expect(res.headers.get("X-RateLimit-Reset")).toBeTruthy();
      vi.restoreAllMocks();
      suppressLog();
    }
  });

  it("三层容错：限流信息查询抛错 + usage 记录抛错 + 审计抛错均不阻断响应", async () => {
    const created = await apiKeyService.createApiKey("w11-err", {
      name: "容错链密钥",
      permissions: ["ai:chat:use"] as never,
      rateLimit: { requests: 5, period: "minute" },
    });
    const svc = apiKeyService as unknown as Record<string, unknown>;
    // ① getApiKeyById 抛错（限流信息 catch 臂）
    svc.getApiKeyById = vi.fn(async () => {
      throw new Error("查询崩溃");
    });
    vi.spyOn(permissionService, "recordApiKeyUsage").mockImplementation(() => {
      throw new Error("usage 记录崩溃");
    });
    svc.logApiKeyUsage = vi.fn(async () => {
      throw new Error("审计崩溃");
    });
    const middleware = withApiAuth({ auditEnabled: true });
    const req = makeRequest("http://localhost/api/v1/chat", {
      Authorization: `Bearer ${created.keyValue}`,
    });
    const res = await middleware(req, vi.fn(async () => NextResponse.json({ ok: true })));
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Api-Key-Id")).toBe(created.keyId);
    // 审计臂（logApiKeyUsage 抛错被吞）——不崩溃即锁
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
  });
});

/* ─── requirePermissions 装饰器 ─── */
describe("requirePermissions 装饰器四臂", () => {
  function makeDecorated(perms: string[]) {
    class Handler {
      async method(req: NextRequest): Promise<NextResponse> {
        return NextResponse.json({ called: true, path: req.nextUrl.pathname });
      }
    }
    const descriptor = Object.getOwnPropertyDescriptor(Handler.prototype, "method")!;
    requirePermissions(perms)(Handler.prototype as never, "method", descriptor);
    // 手动应用装饰器语义（真装饰器引擎由编译器回写——此处显式 defineProperty）
    Object.defineProperty(Handler.prototype, "method", descriptor);
    return new Handler() as Handler & { method: (req: NextRequest) => Promise<NextResponse> };
  }

  const baseAuth = (perms?: string[]) => ({
    authenticated: true,
    apiKeyId: "auth-key",
    ownerId: "auth-owner",
    permissions: perms,
  });

  it("无 auth → 401 未授权", async () => {
    const h = makeDecorated(["admin:api:manage"]);
    const req = makeRequest("http://localhost/api/v1/x");
    const res = await h.method(req);
    expect(res.status).toBe(401);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toBe("未授权");
  });

  it("auth.authenticated=false → 401", async () => {
    const h = makeDecorated(["admin:api:manage"]);
    const req = makeRequest("http://localhost/api/v1/x");
    (req as unknown as { auth: unknown }).auth = { authenticated: false };
    const res = await h.method(req);
    expect(res.status).toBe(401);
  });

  it("admin 权限旁路（console.info 记录 + 原方法透传）", async () => {
    const h = makeDecorated(["admin:api:manage"]);
    const req = makeRequest("http://localhost/api/v1/x");
    (req as unknown as { auth: unknown }).auth = baseAuth(["admin"]);
    const res = await h.method(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { called?: boolean };
    expect(body.called).toBe(true);
  });

  it("权限齐全 → 原方法透传；权限不足 → 403 + required/available 详情", async () => {
    const h = makeDecorated(["ai:chat:use", "storage:local:read"]);
    // 齐全
    const reqOk = makeRequest("http://localhost/api/v1/ok");
    (reqOk as unknown as { auth: unknown }).auth = baseAuth(["ai:chat:use", "storage:local:read"]);
    const resOk = await h.method(reqOk);
    expect(resOk.status).toBe(200);
    // 不足
    const reqBad = makeRequest("http://localhost/api/v1/bad");
    (reqBad as unknown as { auth: unknown }).auth = baseAuth(["ai:chat:use"]);
    const resBad = await h.method(reqBad);
    expect(resBad.status).toBe(403);
    const body = (await resBad.json()) as {
      error?: string;
      message?: string;
      details?: { required?: string[]; available?: string[] };
    };
    expect(body.error).toBe("禁止访问");
    expect(body.message).toBe("API密钥缺少必要的权限");
    expect(body.details?.required).toContain("storage:local:read");
    // auth.permissions 为 undefined → every 短路 → 403 臂
    const reqNoPerms = makeRequest("http://localhost/api/v1/none");
    (reqNoPerms as unknown as { auth: unknown }).auth = baseAuth(undefined);
    const resNoPerms = await h.method(reqNoPerms);
    expect(resNoPerms.status).toBe(403);
  });
});

/* ─── toolService 余量 ─── */
describe("ToolService 余量方法", () => {
  it("getToolsByCategory：命中分类返回子集；未知分类返回空数组", async () => {
    const svc = new ToolService();
    const dev = await svc.getToolsByCategory("开发工具");
    expect(dev.length).toBe(1);
    expect(dev[0].name).toBe("智能代码审查");
    const none = await svc.getToolsByCategory("不存在的分类");
    expect(none).toEqual([]);
  });

  it("searchTools：name/description/category 三通道命中 + 无匹配空态", async () => {
    const svc = new ToolService();
    // name 命中
    const byName = await svc.searchTools("代码审查");
    expect(byName.length).toBe(1);
    // description 命中
    const byDesc = await svc.searchTools("可视化报告");
    expect(byDesc.length).toBe(1);
    // category 命中（大小写归一）
    const byCat = await svc.searchTools("文档工具");
    expect(byCat.length).toBe(1);
    // 无匹配
    const none = await svc.searchTools("zzz-不存在");
    expect(none).toEqual([]);
  });
});

/* ─── getSecurityHeaders 复核（W11 对照锚） ─── */
describe("getSecurityHeaders 复核", () => {
  it("HSTS/Expect-CT 双头在列", () => {
    const h = getSecurityHeaders();
    expect(h["Strict-Transport-Security"]).toContain("max-age=31536000");
    expect(h["Expect-CT"]).toContain("enforce");
    expect(h["Feature-Policy"]).toContain("camera 'none'");
  });
});
