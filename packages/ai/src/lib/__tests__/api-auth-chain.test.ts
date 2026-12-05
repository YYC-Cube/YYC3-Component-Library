/**
 * @file api-auth-chain.test.ts
 * @description API 客户端层逻辑链测试 — apiKeyService 生命周期 · permissionService 角色矩阵/密钥校验/限流 · apiAuthMiddleware 认证链（Bearer/query/cookie 提取 + 权限门槛 + 响应工具族）· apiVersionMiddleware 版本协商
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, api, auth, apikey, permission, middleware, versioning
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import { NextRequest } from "next/server";

import {
  ApiKeyService,
  apiKeyService,
} from "../apiKeyService";
import {
  PermissionService,
  permissionService,
} from "../permissionService";
import {
  authenticateApiRequest,
  getSecurityHeaders,
  validateRequestData,
  createApiResponse,
  createApiErrorResponse,
} from "../apiAuthMiddleware";
import {
  extractApiVersion,
  withApiVersion,
  createVersionedApiPath,
  getVersionedHandler,
} from "../apiVersionMiddleware";
import { ToolService } from "../toolService";

/* ─── 公共工具 ─── */
const suppressLog = () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
};

const makeRequest = (url: string, headers?: Record<string, string>) =>
  new NextRequest(url, { headers });

beforeEach(() => {
  suppressLog();
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ─── apiKeyService ─── */
describe("ApiKeyService 生命周期", () => {
  it("createApiKey 生成 sk_yyc3_ 前缀密钥并初始化使用统计", async () => {
    const svc = new ApiKeyService();
    const created = await svc.createApiKey("user-1", {
      name: "测试密钥",
      description: "W2 批量测试",
      permissions: ["ai:chat:use", "storage:local:read"] as never,
    });
    expect(created.keyId).toMatch(/^api_key_/);
    expect(created.keyValue.startsWith("sk_yyc3_")).toBe(true);
    expect(created.keyValue.length).toBe("sk_yyc3_".length + 32);
    expect(created.name).toBe("测试密钥");
    expect(created.permissions).toEqual(["ai:chat:use", "storage:local:read"]);
    expect(created.createdAt).toBeTruthy();

    const report = svc.getApiKeyUsageReport(created.keyId);
    expect(report?.usageCount).toBe(0);
    expect(report?.requestHistory).toEqual([]);
  });

  it("validateApiKey：有效/无效/禁用/过期 四分支", async () => {
    const svc = new ApiKeyService();
    const created = await svc.createApiKey("user-2", {
      name: "校验密钥",
      permissions: ["ai:chat:use"] as never,
    });

    // 有效
    const ok = await svc.validateApiKey(created.keyValue);
    expect(ok.valid).toBe(true);
    expect(ok.apiKey?.ownerId).toBe("user-2");

    // 无效
    const invalid = await svc.validateApiKey("sk_yyc3_not_exist");
    expect(invalid.valid).toBe(false);
    expect(invalid.error).toBe("无效的API密钥");

    // 禁用（revoke 后 isActive=false）
    await svc.revokeApiKey(created.keyId, "user-2");
    const revoked = await svc.validateApiKey(created.keyValue);
    expect(revoked.valid).toBe(false);
    expect(revoked.error).toBe("API密钥已被禁用");

    // 过期（注入式存储留存原始 key 值）
    const saved: { key: string }[] = [];
    const expSvc = new ApiKeyService({
      save: async (k) => {
        saved.push({ key: k.key });
      },
      getById: async () => null,
      getByKey: async (key) =>
        saved.find((s) => s.key === key)
          ? ({
              id: "expired",
              key,
              ownerId: "user-2",
              name: "过期密钥",
              permissions: [],
              scopes: [],
              createdAt: new Date().toISOString(),
              expiresAt: new Date(Date.now() - 86400_000).toISOString(),
              isActive: true,
              rateLimit: { requests: 1000, period: "hour" },
            } as never)
          : null,
      getAllByOwner: async () => [],
      update: async () => {},
      delete: async () => {},
      exists: async () => false,
    });
    await expSvc.createApiKey("user-2", {
      name: "过期密钥",
      permissions: [] as never,
      expirationDate: new Date(Date.now() - 86400_000).toISOString(),
    });
    const expired = await expSvc.validateApiKey(saved[0].key);
    expect(expired.valid).toBe(false);
    expect(expired.error).toBe("API密钥已过期");
  });

  it("revokeApiKey 所有权校验：非 owner 拒绝", async () => {
    const svc = new ApiKeyService();
    const created = await svc.createApiKey("owner-a", {
      name: "所有权密钥",
      permissions: [] as never,
    });
    expect(await svc.revokeApiKey(created.keyId, "owner-b")).toBe(false);
    expect(await svc.revokeApiKey(created.keyId, "owner-a")).toBe(true);
    expect(await svc.revokeApiKey("ghost-id", "owner-a")).toBe(false);
  });

  it("hasPermission / recordUsage / getUserApiKeys 统计链", async () => {
    const svc = new ApiKeyService();
    const created = await svc.createApiKey("user-3", {
      name: "统计密钥",
      permissions: ["ai:chat:use"] as never,
      rateLimit: { requests: 5, period: "minute" },
    });
    expect(await svc.hasPermission(created.keyId, "ai:chat:use")).toBe(true);
    expect(await svc.hasPermission(created.keyId, "admin:api:manage")).toBe(false);
    expect(await svc.hasPermission("ghost", "ai:chat:use")).toBe(false);

    await svc.recordUsage(created.keyId, "/api/v1/chat", 200, 12);
    await svc.recordUsage(created.keyId, "/api/v1/models", 500, 40);
    const report = svc.getApiKeyUsageReport(created.keyId);
    expect(report?.usageCount).toBe(2);
    expect(report?.requestHistory).toHaveLength(2);
    expect(report?.requestHistory[0]).toMatchObject({
      endpoint: "/api/v1/chat",
      status: 200,
      responseTime: 12,
    });

    const list = await svc.getUserApiKeys("user-3");
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      id: created.keyId,
      name: "统计密钥",
      isActive: true,
      usageCount: 2,
    });
    expect(list[0].lastUsed).toBeTruthy();
    expect(await svc.getUserApiKeys("nobody")).toEqual([]);
  });

  it("recordUsage 对未知密钥静默跳过；单例 apiKeyService 可用", async () => {
    await expect(
      apiKeyService.recordUsage("no-such-key", "/x", 200, 1)
    ).resolves.toBeUndefined();
    const created = await apiKeyService.createApiKey("singleton-owner", {
      name: "单例密钥",
      permissions: [] as never,
    });
    expect(created.keyValue.startsWith("sk_yyc3_")).toBe(true);
  });
});

/* ─── permissionService ─── */
describe("PermissionService 角色矩阵与密钥管理", () => {
  it("user/developer/admin 权限继承链", () => {
    const svc = new PermissionService();
    const user = svc.getUserPermissions("user");
    const dev = svc.getUserPermissions("developer");
    const admin = svc.getUserPermissions("admin");
    expect(user).toContain("ui:component:use");
    expect(user).not.toContain("admin:user:manage");
    // developer 继承 user 全量 + 特有
    for (const p of user) expect(dev).toContain(p);
    expect(dev).toContain("ui:component:register");
    expect(dev).toContain("storage:cloud:write");
    for (const p of dev) expect(admin).toContain(p);
    expect(admin).toContain("admin:plugin:manage");
  });

  it("hasPermission / hasAnyPermission / hasAllPermissions", () => {
    const svc = new PermissionService();
    expect(svc.hasPermission("user", "ai:chat:use")).toBe(true);
    expect(svc.hasPermission("user", "admin:user:manage")).toBe(false);
    expect(
      svc.hasAnyPermission("user", ["admin:user:manage", "storage:local:read"])
    ).toBe(true);
    expect(svc.hasAnyPermission("user", ["admin:user:manage"])).toBe(false);
    expect(
      svc.hasAllPermissions("user", ["ai:chat:use", "ui:dialog:open"])
    ).toBe(true);
    expect(
      svc.hasAllPermissions("user", ["ai:chat:use", "admin:user:manage"])
    ).toBe(false);
    // 未知角色回退空权限表
    expect(svc.hasPermission("ghost" as never, "ai:chat:use")).toBe(false);
    expect(svc.getUserPermissions("ghost" as never)).toEqual([]);
  });

  it("generateApiKey + validateApiKey 全链（有效/过期/禁用/无效）", () => {
    const svc = new PermissionService();
    const key = svc.generateApiKey("矩阵密钥", "owner-p", ["ai:chat:use"], {
      description: "desc",
      rateLimit: { requests: 2, period: "minute" },
    });
    expect(key.id).toMatch(/^api_key_/);
    expect(key.scopes).toEqual(["ai"]);
    expect(key.isActive).toBe(true);
    expect(svc.validateApiKey(key.key).valid).toBe(true);

    // 无效
    expect(svc.validateApiKey("sk_missing").error).toBe("无效的API密钥");

    // 禁用
    expect(svc.revokeApiKey(key.id)).toBe(true);
    expect(svc.revokeApiKey("ghost-key")).toBe(false);
    const afterRevoke = svc.validateApiKey(key.key);
    expect(afterRevoke.valid).toBe(false);
    expect(afterRevoke.error).toBe("API密钥已被禁用");

    // 过期
    const expKey = svc.generateApiKey("过期密钥", "owner-p", [], {
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    });
    const expiredResult = svc.validateApiKey(expKey.key);
    expect(expiredResult.valid).toBe(false);
    expect(expiredResult.error).toBe("API密钥已过期");
  });

  it("hasApiKeyPermission / recordApiKeyUsage / isRateLimited 三周期", () => {
    const svc = new PermissionService();
    const key = svc.generateApiKey("限流密钥", "owner-r", ["ai:chat:use"], {
      rateLimit: { requests: 2, period: "minute" },
    });
    expect(svc.hasApiKeyPermission(key.id, "ai:chat:use")).toBe(true);
    expect(svc.hasApiKeyPermission(key.id, "admin:api:manage")).toBe(false);
    expect(svc.hasApiKeyPermission("ghost", "ai:chat:use")).toBe(false);

    svc.recordApiKeyUsage(key.id, "/a", 200, 5);
    svc.recordApiKeyUsage(key.id, "/b", 200, 5);
    expect(svc.isRateLimited(key.id)).toBe(true); // 2/2 minute
    expect(svc.isRateLimited("ghost")).toBe(false);

    // hour / day / 未知周期不越限
    const hourKey = svc.generateApiKey("h", "o", [], {
      rateLimit: { requests: 1, period: "hour" },
    });
    svc.recordApiKeyUsage(hourKey.id, "/a", 200, 1);
    expect(svc.isRateLimited(hourKey.id)).toBe(true);
    const dayKey = svc.generateApiKey("d", "o", [], {
      rateLimit: { requests: 1, period: "day" },
    });
    svc.recordApiKeyUsage(dayKey.id, "/a", 200, 1);
    expect(svc.isRateLimited(dayKey.id)).toBe(true);
    const oddKey = svc.generateApiKey("x", "o", [], {
      rateLimit: { requests: 1, period: "week" as never },
    });
    svc.recordApiKeyUsage(oddKey.id, "/a", 200, 1);
    expect(svc.isRateLimited(oddKey.id)).toBe(false);
  });

  it("getPermissionDescription 覆盖已知与未知权限；单例可用", () => {
    const svc = new PermissionService();
    expect(svc.getPermissionDescription("ai:chat:use")).toBe("AI聊天");
    expect(svc.getPermissionDescription("no:such" as never)).toBe("未知权限");
    expect(
      permissionService.getPermissionDescription("admin:user:manage")
    ).toBe("管理用户");
  });
});

/* ─── apiAuthMiddleware ─── */
describe("authenticateApiRequest 认证链", () => {
  it("缺少密钥 → 未认证（requireAuthentication）", async () => {
    const req = makeRequest("http://localhost/api/v1/models");
    const r1 = await authenticateApiRequest(req);
    expect(r1.authenticated).toBe(false);
    expect(r1.error).toBe("缺少API密钥");

    // 免认证模式放行
    const r2 = await authenticateApiRequest(req, { requireAuthentication: false });
    expect(r2.authenticated).toBe(true);
  });

  it("skipPaths 前缀跳过认证", async () => {
    const req = makeRequest("http://localhost/healthz/ping");
    const r = await authenticateApiRequest(req, { skipPaths: ["/healthz"] });
    expect(r.authenticated).toBe(true);
    expect(r.error).toBeUndefined();
  });

  it("Bearer / query / cookie 三通道密钥提取 + 全链认证通过", async () => {
    const created = await apiKeyService.createApiKey("auth-owner", {
      name: "认证链密钥",
      permissions: ["ai:chat:use", "storage:local:read"] as never,
    });

    // Bearer
    const rBearer = await authenticateApiRequest(
      makeRequest("http://localhost/api/v1/chat", {
        Authorization: `Bearer ${created.keyValue}`,
      }),
      { requiredPermissions: ["ai:chat:use"] }
    );
    expect(rBearer.authenticated).toBe(true);
    expect(rBearer.apiKeyId).toBe(created.keyId);
    expect(rBearer.ownerId).toBe("auth-owner");
    expect(rBearer.permissions).toContain("ai:chat:use");
    expect(rBearer.apiKeyInfo?.active).toBe(true);
    expect(rBearer.apiKeyInfo?.usageCount).toBeGreaterThanOrEqual(1);

    // query 参数
    const rQuery = await authenticateApiRequest(
      makeRequest(`http://localhost/api/v1/chat?api_key=${created.keyValue}`)
    );
    expect(rQuery.authenticated).toBe(true);

    // cookie
    const rCookie = await authenticateApiRequest(
      makeRequest("http://localhost/api/v1/chat", {
        Cookie: `api_key=${created.keyValue}`,
      })
    );
    expect(rCookie.authenticated).toBe(true);
  });

  it("无效密钥 → 拒绝；权限不足 → 拒绝", async () => {
    const rBad = await authenticateApiRequest(
      makeRequest("http://localhost/api/v1/x", {
        Authorization: "Bearer sk_yyc3_invalid",
      })
    );
    expect(rBad.authenticated).toBe(false);

    const created = await apiKeyService.createApiKey("perm-owner", {
      name: "权限密钥",
      permissions: ["ai:chat:use"] as never,
    });
    const rPerm = await authenticateApiRequest(
      makeRequest("http://localhost/api/v1/admin", {
        Authorization: `Bearer ${created.keyValue}`,
      }),
      { requiredPermissions: ["admin:api:manage"] }
    );
    expect(rPerm.authenticated).toBe(false);
    expect(rPerm.error).toBe("API密钥缺少必要的权限");
  });
});

describe("apiAuthMiddleware 响应工具族", () => {
  it("getSecurityHeaders 返回全套安全头", () => {
    const h = getSecurityHeaders();
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["Strict-Transport-Security"]).toContain("max-age=31536000");
    expect(h["Content-Security-Policy"]).toContain("default-src 'self'");
  });

  it("validateRequestData：对象通过 / 非对象拒绝", () => {
    const ok = validateRequestData<{ a: number }>({ a: 1 }, {});
    expect(ok.valid).toBe(true);
    expect(ok.data?.a).toBe(1);
    const bad = validateRequestData("not-object", {});
    expect(bad.valid).toBe(false);
    expect(bad.error).toBe("请求数据必须是有效的JSON对象");
  });

  it("createApiResponse / createApiErrorResponse 头与状态码", async () => {
    const res = createApiResponse({ ok: true }, { status: 201, headers: { "X-Custom": "v" } });
    expect(res.status).toBe(201);
    expect(res.headers.get("X-Custom")).toBe("v");
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    const body = await res.json();
    expect(body).toEqual({ ok: true });

    const errRes = createApiErrorResponse(new Error("出错了"), 422);
    expect(errRes.status).toBe(422);
    const errBody = await errRes.json();
    expect(errBody.error).toBe("出错了");
    expect(errBody.statusCode).toBe(422);

    const errRes2 = createApiErrorResponse("字符串错误");
    expect(errRes2.status).toBe(400);
    expect((await errRes2.json()).error).toBe("字符串错误");
  });
});

/* ─── apiVersionMiddleware ─── */
describe("apiVersionMiddleware 版本协商", () => {
  it("extractApiVersion：路径版本 / 头版本 / 默认回退", () => {
    const r1 = extractApiVersion(makeRequest("http://localhost/api/v1/models"));
    expect(r1).toEqual({ version: "v1", normalizedPath: "/api/models", isDefaultVersion: true });

    const r2 = extractApiVersion(makeRequest("http://localhost/api/nope/models"), {
      supportedVersions: ["v1", "v2"],
      defaultVersion: "v1",
    });
    expect(r2.version).toBe("v1");
    expect(r2.normalizedPath).toBe("/api/nope/models");

    // header 方式
    const r3 = extractApiVersion(
      makeRequest("http://localhost/api/models", { "X-API-Version": "v2" }),
      { versionMethod: "header", supportedVersions: ["v1", "v2"], defaultVersion: "v1" }
    );
    expect(r3.version).toBe("v2");
    expect(r3.isDefaultVersion).toBe(false);

    // both 方式下路径优先，无路径版本时头补位
    const r4 = extractApiVersion(
      makeRequest("http://localhost/api/models", { "X-API-Version": "v2" }),
      { versionMethod: "both", supportedVersions: ["v1", "v2"], defaultVersion: "v1" }
    );
    expect(r4.version).toBe("v2");
  });

  it("withApiVersion：透传 + 版本响应头 + 不支持版本降级", async () => {
    const handler = vi.fn(async () => {
      const { NextResponse } = await import("next/server");
      return NextResponse.json({ ok: true });
    });
    const wrapped = withApiVersion({ supportedVersions: ["v1", "v2"] })(handler);

    const res = await wrapped(makeRequest("http://localhost/api/v2/models"));
    expect(res.headers.get("X-API-Version")).toBe("v2");
    expect(res.headers.get("X-API-Version-Default")).toBe("false");
    expect(handler).toHaveBeenCalledOnce();

    // 不受支持的路径版本（v9）：extractApiVersion 取不到受支持版本时回退默认
    // 版本（v1）继续放行——withApiVersion 的 400 分支为不可达死分支（版本协商
    // 出口恒为受支持集合成员），此处按实运行为准：X-API-Version=v1
    const strict = withApiVersion({ supportedVersions: ["v1"], allowFallback: false })(
      async () => {
        const { NextResponse } = await import("next/server");
        return NextResponse.json({ ok: true });
      }
    );
    const fallbackRes = await strict(makeRequest("http://localhost/api/v9/models"));
    expect(fallbackRes.status).toBe(200);
    expect(fallbackRes.headers.get("X-API-Version")).toBe("v1");
    expect(fallbackRes.headers.get("X-API-Version-Default")).toBe("true");
  });

  it("createVersionedApiPath 拼接规则", () => {
    expect(createVersionedApiPath("v2", "/models")).toBe("/api/v2/models");
    expect(createVersionedApiPath("v2", "models")).toBe("/api/v2/models");
  });

  it("getVersionedHandler：按版本分发 / 默认处理器 / 404", async () => {
    const { NextResponse } = await import("next/server");
    const v2 = vi.fn(async () => NextResponse.json({ from: "v2" }));
    const fallback = vi.fn(async () => NextResponse.json({ from: "default" }));
    const dispatch = getVersionedHandler({ v2 }, fallback);

    const req = makeRequest("http://localhost/api/v2/x");
    (req as unknown as { apiVersion: { version: string } }).apiVersion = { version: "v2" };
    expect((await (await dispatch(req)).json()).from).toBe("v2");

    const reqDefault = makeRequest("http://localhost/api/v1/x");
    (reqDefault as unknown as { apiVersion: { version: string } }).apiVersion = {
      version: "v1",
    };
    expect((await (await dispatch(reqDefault)).json()).from).toBe("default");

    const noHandler = getVersionedHandler({});
    const res404 = await noHandler(makeRequest("http://localhost/api/x"));
    expect(res404.status).toBe(404);
  });
});

/* ─── toolService ─── */
describe("ToolService 目录逻辑", () => {
  it("getAllTools 返回 6 件套且字段完整", async () => {
    const svc = new ToolService();
    const tools = await svc.getAllTools();
    expect(tools).toHaveLength(6);
    expect(tools[0]).toMatchObject({
      id: "1",
      name: "智能代码审查",
      priority: "high",
      isImplemented: true,
    });
    expect(tools.filter((t) => t.isImplemented)).toHaveLength(5);
  });

  it("getToolById 命中与未命中", async () => {
    const svc = new ToolService();
    expect((await svc.getToolById("3"))?.name).toBe("多语言翻译助手");
    expect(await svc.getToolById("999")).toBeNull();
  });

  it("getToolCategories 分组计数与子工具回链", async () => {
    const svc = new ToolService();
    const categories = await svc.getToolCategories();
    expect(categories.length).toBeGreaterThanOrEqual(5);
    const total = categories.reduce((sum, c) => sum + c.count, 0);
    expect(total).toBe(6);
    for (const c of categories) {
      expect(c.description).toBe(`${c.name}工具集合`);
      expect(c.tools.length).toBe(c.count);
    }
  });
});
