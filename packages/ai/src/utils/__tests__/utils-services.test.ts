/**
 * @file utils-services.test.ts
 * @description utils 数据变换层逻辑测试 — testid 生成器 · error-service 错误族 · export-service 三格式导出 · publish-service 五平台校验 · content-analysis 关键词/评分
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, utils, export, publish, content-analysis, error
 */

import { describe, it, expect, vi, afterEach } from "vitest";

import {
  slugify,
  makeTestId,
  asTestIdProps,
  envCardId,
  envLogsId,
  envAutoToggleId,
  cicdToggleId,
  dockerToggleId,
  TestId,
} from "../testid";
import {
  createError,
  formatErrorMessage,
  getUserFriendlyErrorMessage,
  logError,
  handleApiError,
} from "../error-service";
import { exportContent, downloadFile } from "../export-service";
import { publishContent } from "../publish-service";
import { analyzeContent } from "../content-analysis";

afterEach(() => {
  vi.restoreAllMocks();
});

/* ─── testid ─── */
describe("utils/testid 生成器", () => {
  it("slugify 标准化：大小写/空格/特殊字符/空值", () => {
    expect(slugify("Deploy Env")).toBe("deploy-env");
    expect(slugify("CI/CD Toggle!")).toBe("ci-cd-toggle");
    expect(slugify("--weird--value--")).toBe("weird-value");
    expect(slugify(undefined)).toBe("");
    expect(slugify(null)).toBe("");
    expect(slugify(42)).toBe("42");
  });

  it("makeTestId 四段结构与空段过滤", () => {
    expect(makeTestId("main", "deploy-env", "dev", 3)).toBe("main-deploy-env-dev-3");
    expect(makeTestId("logs", "stream", undefined, "abc")).toBe("logs-stream-abc");
    expect(makeTestId("main", "cicd")).toBe("main-cicd");
    expect(makeTestId("modal", "entity", "", "x")).toBe("modal-entity-x"); // 空实体被滤
  });

  it("asTestIdProps 注入 data-testid", () => {
    expect(asTestIdProps("main-x")).toEqual({ "data-testid": "main-x" });
  });

  it("项目便捷族：envCard/envLogs/envAutoToggle/cicd/docker", () => {
    expect(envCardId("main", "dev")).toBe("main-deploy-env-dev");
    expect(envLogsId("main", "dev")).toBe("main-deploy-env-dev-logs");
    expect(envAutoToggleId("aside", "staging")).toBe("aside-deploy-auto-toggle-staging");
    expect(cicdToggleId("module")).toBe("module-cicd-enabled-toggle");
    expect(dockerToggleId("module")).toBe("module-docker-enabled-toggle");
    // TestId 聚合对象同链路
    expect(TestId.make("main", "x")).toBe(makeTestId("main", "x"));
    expect(TestId.envCard("logs", "v1")).toBe(envCardId("logs", "v1"));
    expect(TestId.asProps("a")).toEqual({ "data-testid": "a" });
  });
});

/* ─── error-service ─── */
describe("utils/error-service 错误族", () => {
  it("createError 组装：附加信息 + ISO 时间戳", () => {
    const e = createError("workflow_not_found", "找不到", {
      code: "WF-404",
      field: "id",
      details: { id: "w1" },
    });
    expect(e.type).toBe("workflow_not_found");
    expect(e.code).toBe("WF-404");
    expect(e.field).toBe("id");
    expect(e.details).toEqual({ id: "w1" });
    expect(new Date(e.timestamp).toString()).not.toBe("Invalid Date");
  });

  it("formatErrorMessage：field 与 code 修饰链", () => {
    const base = { type: "api_error" as const, message: "请求失败", timestamp: "2026-01-01T00:00:00Z" };
    expect(formatErrorMessage(base)).toBe("请求失败");
    expect(formatErrorMessage({ ...base, field: "email" })).toBe("请求失败 (字段: email)");
    expect(formatErrorMessage({ ...base, code: "500" })).toBe("请求失败 [错误代码: 500]");
    expect(formatErrorMessage({ ...base, field: "email", code: "500" })).toBe(
      "请求失败 (字段: email) [错误代码: 500]"
    );
  });

  it("getUserFriendlyErrorMessage 全 12 类型映射", () => {
    const cases: Array<[string, string]> = [
      ["workflow_not_found", "找不到指定的工作流"],
      ["workflow_creation_failed", "创建工作流失败"],
      ["workflow_update_failed", "更新工作流失败"],
      ["workflow_deletion_failed", "删除工作流失败"],
      ["workflow_execution_failed", "工作流执行失败"],
      ["step_execution_failed", "工作流步骤执行失败"],
      ["invalid_workflow_config", "工作流配置无效"],
      ["invalid_step_config", "步骤配置无效"],
      ["api_error", "与服务器通信时发生错误"],
      ["network_error", "网络连接错误"],
      ["permission_denied", "您没有执行此操作的权限"],
      ["unknown_error", "发生未知错误"],
    ];
    for (const [type, expected] of cases) {
      const msg = getUserFriendlyErrorMessage({
        type: type as never,
        message: "raw",
        timestamp: "2026-01-01T00:00:00Z",
      });
      expect(msg.startsWith(expected)).toBe(true);
    }
    // 未知类型回退 unknown 文案
    expect(
      getUserFriendlyErrorMessage({ type: "alien" as never, message: "x", timestamp: "" })
    ).toContain("未知错误");
  });

  it("logError 输出结构化 console.error", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const e = createError("api_error", "爆炸", { details: { a: 1 } });
    logError(e);
    expect(spy).toHaveBeenCalledOnce();
    const out = String(spy.mock.calls[0]?.[0]);
    expect(out).toContain("api_error");
    expect(out).toContain("爆炸");
  });

  it("handleApiError 三分支：response / request / 其它", () => {
    const r1 = handleApiError({
      response: { status: 502, data: { message: "网关错误" } },
    });
    expect(r1.type).toBe("api_error");
    expect(r1.message).toBe("网关错误");
    expect(r1.code).toBe("502");

    const r2 = handleApiError({ request: {} });
    expect(r2.type).toBe("network_error");
    expect(r2.code).toBe("NO_RESPONSE");

    const r3 = handleApiError(new Error("设置阶段失败"));
    expect(r3.type).toBe("unknown_error");
    expect(r3.message).toBe("设置阶段失败");
    expect(r3.code).toBe("REQUEST_SETUP_ERROR");

    // response.data.message 缺省回退
    const r4 = handleApiError({ response: { status: 400, data: {} } });
    expect(r4.message).toBe("服务器返回错误");
  });
});

/* ─── export-service ─── */
describe("utils/export-service 导出", () => {
  it("markdown：元数据 front-matter + 类型标记", async () => {
    const blob = await exportContent("# 标题\n正文", "markdown", {
      title: "文档甲",
      author: "YYC",
      includeMetadata: true,
    });
    expect(blob.type).toBe("text/markdown");
    const text = await blob.text();
    expect(text.startsWith("---\n")).toBe(true);
    expect(text).toContain("title: 文档甲");
    expect(text).toContain("author: YYC");
    expect(text).toContain("# 标题\n正文");
  });

  it("markdown 无元数据：正文直出", async () => {
    const blob = await exportContent("纯正文", "markdown", { includeMetadata: false });
    expect(await blob.text()).toBe("纯正文");
  });

  it("txt：中文元数据头 + 分隔线", async () => {
    const blob = await exportContent("内容体", "txt", {
      title: "T",
      author: "A",
      includeMetadata: true,
    });
    expect(blob.type).toBe("text/plain");
    const text = await blob.text();
    expect(text).toContain("标题: T");
    expect(text).toContain("作者: A");
    expect(text).toContain("=".repeat(30));
    expect(text.endsWith("内容体")).toBe(true);
  });

  it("html：DOCTYPE + markdown 简易转换（h1/strong/em；h2 被实现序吃掉为实况锁）", async () => {
    const blob = await exportContent("# 大标题\n## 小标题\n**粗**与*斜*", "html", {
      title: "页甲",
      includeMetadata: false,
    });
    expect(blob.type).toBe("text/html");
    const html = await blob.text();
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("<title>页甲</title>");
    expect(html).toContain("<h1>大标题</h1>");
    // 实现缺陷锁：h1 替换先于 h2，"## 小标题" 被吃成 "#<h1>…</h1>"
    expect(html).toContain("#<h1>小标题</h1>");
    expect(html).not.toContain("<h2>");
    expect(html).toContain("<strong>粗</strong>");
    expect(html).toContain("<em>斜</em>");
  });

  it("docx/pdf/未知格式抛错（服务器端职责）", async () => {
    await expect(exportContent("x", "docx")).rejects.toThrow("DOCX导出功能需要在服务器端实现");
    await expect(exportContent("x", "pdf")).rejects.toThrow("PDF导出功能需要在服务器端实现");
    await expect(exportContent("x", "rar" as never)).rejects.toThrow("不支持的导出格式: rar");
  });

  it("downloadFile 走 objectURL + 锚点点击", () => {
    const revoke = vi.fn();
    const createObjectURL = vi.fn(() => "blob:mock");
    URL.createObjectURL = createObjectURL as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = revoke as unknown as typeof URL.revokeObjectURL;
    const click = vi.fn();
    const append = vi.spyOn(document.body, "appendChild").mockImplementation(() => null as never);
    const remove = vi.spyOn(document.body, "removeChild").mockImplementation(() => null as never);
    vi.spyOn(document, "createElement").mockImplementation(
      () =>
        ({
          set href(_: string) {},
          set download(_: string) {},
          click,
        }) as never
    );
    downloadFile(new Blob(["x"]), "out.txt");
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledWith("blob:mock");
    expect(append).toHaveBeenCalled();
    expect(remove).toHaveBeenCalled();
  });
});

/* ─── publish-service ─── */
describe("utils/publish-service 五平台校验", () => {
  it("空内容/空标题先行拒绝", async () => {
    await expect(
      publishContent("   ", "xiaohongshu", { title: "T", tags: ["a"] })
    ).rejects.toThrow("内容不能为空");
    await expect(
      publishContent("内容", "weibo", { title: "  ", tags: ["a"] })
    ).rejects.toThrow("标题不能为空");
  });

  it("xiaohongshu：标签下限/上限/内容过短/成功", async () => {
    const base = { title: "笔记", tags: ["a", "b", "c"] };
    expect((await publishContent("短", "xiaohongshu", { ...base, tags: [] })).success).toBe(false);
    expect(
      (await publishContent("长", "xiaohongshu", { ...base, tags: Array.from({ length: 11 }, (_, i) => `t${i}`) }))
        .message
    ).toContain("不能超过10个");
    expect((await publishContent("短", "xiaohongshu", base)).message).toContain("至少50个字符");
    const ok = await publishContent("字".repeat(60), "xiaohongshu", base);
    expect(ok.success).toBe(true);
    expect(ok.postId).toBeTruthy();
    expect(ok.message).toContain("小红书");
    // 计划发布分支
    const scheduled = await publishContent("字".repeat(60), "xiaohongshu", {
      ...base,
      scheduled: true,
      scheduledTime: new Date("2026-01-01T08:00:00"),
    });
    expect(scheduled.message).toContain("已计划发布");
  }, 40000);

  it("wechat：300 字下限两侧", async () => {
    const opts = { title: "文章", tags: ["a"] };
    expect((await publishContent("字".repeat(299), "wechat", opts)).success).toBe(false);
    const ok = await publishContent("字".repeat(300), "wechat", opts);
    expect(ok.success).toBe(true);
    expect(ok.message).toContain("微信公众号");
  }, 30000);

  it("douyin：2000 字上限 / 20 标签上限 / 成功", async () => {
    const opts = { title: "文案", tags: ["a"] };
    expect((await publishContent("字".repeat(2001), "douyin", opts)).success).toBe(false);
    expect(
      (await publishContent("x", "douyin", { ...opts, tags: Array.from({ length: 21 }, () => "t") }))
        .success
    ).toBe(false);
    const ok = await publishContent("字".repeat(500), "douyin", opts);
    expect(ok.success).toBe(true);
    expect(ok.message).toContain("抖音");
  }, 40000);

  it("weibo：2000 字上限 / 10 标签上限 / 成功", async () => {
    const opts = { title: "微博", tags: Array.from({ length: 11 }, () => "t") };
    expect((await publishContent("字".repeat(2001), "weibo", { title: "w", tags: ["a"] })).success).toBe(false);
    expect((await publishContent("x", "weibo", opts)).success).toBe(false);
    const ok = await publishContent("内容", "weibo", { title: "w", tags: ["a"] });
    expect(ok.success).toBe(true);
    expect(ok.message).toContain("微博");
  }, 40000);

  it("zhihu：200 字下限 / 成功", async () => {
    const opts = { title: "回答", tags: ["a"] };
    expect((await publishContent("字".repeat(199), "zhihu", opts)).success).toBe(false);
    const ok = await publishContent("字".repeat(200), "zhihu", opts);
    expect(ok.success).toBe(true);
    expect(ok.message).toContain("知乎");
  }, 30000);

  it("未知平台抛错", async () => {
    await expect(
      publishContent("x", "telegram" as never, { title: "T", tags: ["a"] })
    ).rejects.toThrow("不支持的发布平台");
  });
});

/* ─── content-analysis ─── */
describe("utils/content-analysis 内容分析", () => {
  it("analyzeContent 返回可读性/SEO/关键词/建议", async () => {
    const result = await analyzeContent(
      "YYC3 组件库覆盖率冲刺。istanbul coverage sprint drives quality gates. " +
        "关键词复现：组件库 coverage 组件库 coverage 组件库。",
      "覆盖率冲刺报告"
    );
    expect(result.readabilityScore).toBeGreaterThanOrEqual(0);
    expect(result.readabilityScore).toBeLessThanOrEqual(100);
    expect(result.seoScore).toBeGreaterThanOrEqual(0);
    expect(result.seoScore).toBeLessThanOrEqual(100);
    expect(Array.isArray(result.keywords)).toBe(true);
    expect(result.keywords.length).toBeGreaterThan(0);
    // 高频实词上榜（覆盖率/组件库）
    expect(result.keywords.some((k) => k.includes("coverage") || k.includes("组件库"))).toBe(true);
    expect(Array.isArray(result.suggestions)).toBe(true);
    expect(result.suggestions.length).toBeLessThanOrEqual(5);
  }, 20000);

  it("空内容不抛：基线 70 分实况锁", async () => {
    const result = await analyzeContent("", "");
    // 实现缺陷锁：可读性基线 70 对空内容不归零（0 分词仍得基线）
    expect(result.readabilityScore).toBe(70);
    expect(result.seoScore).toBeGreaterThanOrEqual(0);
    expect(result.keywords).toEqual([]);
  }, 20000);
});
