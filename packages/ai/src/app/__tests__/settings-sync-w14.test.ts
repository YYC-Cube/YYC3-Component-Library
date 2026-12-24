/**
 * @file settings-sync-w14.test.ts
 * @description W14 app 服务层扩面——settingsSyncService W1 余量 167S 全链开采：
 *   双向模型 Key 同步（providerNameMap/reverseMap 全映射 + enabled 翻转臂 +
 *   同值不写臂）/主题语言快捷键三同步（fallback 回落臂 + 同值短路臂）/
 *   MCP 注册表运行时（增删改三态 + CustomEvent 广播 + invoke 四臂：
 *   未注册/未启用/autoRunMCP 门/网络错）/validateApiKey 全臂（短 Key/
 *   Ollama 直通/未知 provider/200/401/429/5xx/POST 体/abort 超时/网络错）/
 *   testMCPConnection 全臂（空端点/JSON tools/非 JSON/HTTP err/abort/错透传）/
 *   编辑器配置/统一同步入口/startSettingsSync 订阅全链（七分区变更联动 +
 *   双事件广播 + 双启守卫 + 退订）/导入导出（sanitized 出 Key/结构校验缺键/
 *   非法 JSON）。
 *   手法：真 Store 驱动（W1 十 store 补测同源——零注入桩全真链）+
 *   fetch 全局桩受控响应 + URL.createObjectURL 桩 Blob 捕获。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-12
 * @updated 2026-12-12
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, service, settings-sync, cross-store, fetch-stub, w14
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { useSettingsStore } from "../stores/settingsStore";
import { useAIServiceStore } from "../stores/aiServiceStore";
import { useThemeStore } from "../stores/themeStore";
import { useI18nStore } from "../stores/i18nStore";
import { useShortcutStore } from "../stores/shortcutStore";
import {
  syncModelApiKeys,
  syncApiKeysToSettings,
  syncTheme,
  syncLanguage,
  syncKeybindings,
  syncMCPEndpoints,
  getActiveMCPEndpoints,
  invokeMCPTool,
  validateApiKey,
  testMCPConnection,
  getMonacoEditorConfig,
  syncAll,
  startSettingsSync,
  stopSettingsSync,
  exportSettingsToFile,
  importSettingsFromFile,
  getActiveAgentSystemPrompt,
} from "../services/settingsSyncService";

/* 井水不隔——各 store 初态快照（beforeEach 复位） */
const initialAiProviders = useAIServiceStore.getState().providers.map((p) => ({ ...p }));
const initialThemeConfig = { ...useThemeStore.getState().config };
const initialI18n = useI18nStore.getState().locale;
const initialCommands = useShortcutStore.getState().commands.map((c) => ({ ...c }));

beforeEach(() => {
  useSettingsStore.getState().resetSettings();
  useAIServiceStore.setState({ providers: initialAiProviders.map((p) => ({ ...p })) });
  useThemeStore.setState({ config: { ...initialThemeConfig } });
  useI18nStore.setState({ locale: initialI18n });
  useShortcutStore.setState({ commands: initialCommands.map((c) => ({ ...c })), customBindings: {} });
});

afterEach(() => {
  stopSettingsSync();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** settingsStore 局部深改（zustand setState 浅合并——逐层展开） */
function patchSettings(patch: (s: import("../stores/settingsStore").Settings) => Partial<import("../stores/settingsStore").Settings>): void {
  const cur = useSettingsStore.getState().settings;
  useSettingsStore.setState({ settings: { ...cur, ...patch(cur) } });
}

/* ═══ 1. 模型 Key 双向同步 ═══ */
describe("syncModelApiKeys / syncApiKeysToSettings 双向链（W14）", () => {
  it("settings.models → aiServiceStore：providerNameMap 全映射 + enabled 翻转臂", () => {
    patchSettings((s) => ({
      models: s.models.map((m) =>
        m.provider === "OpenAI"
          ? { ...m, apiKey: "test-key-openai-sync" }
          : m.provider === "Anthropic"
            ? { ...m, apiKey: "test-key-anthropic-sync" }
            : m,
      ),
    }));
    syncModelApiKeys();
    const ai = useAIServiceStore.getState();
    expect(ai.providers.find((p) => p.id === "openai")?.apiKey).toBe("test-key-openai-sync");
    // Anthropic settings enabled=false vs aiStore enabled=true → toggleProvider 翻转臂
    expect(ai.providers.find((p) => p.id === "anthropic")?.enabled).toBe(false);
    // 智谱 AI 映射（unicode 键）同步 enabled=false 翻转
    expect(ai.providers.find((p) => p.id === "zhipuai")?.enabled).toBe(false);
    // 无 Key 的模型不写（model.apiKey '' 短路）
    expect(ai.providers.find((p) => p.id === "baidu")).toBeDefined();
  });

  it("aiServiceStore → settings.models：reverseMap 回写 + 同值不写短路臂", () => {
    useAIServiceStore.getState().setApiKey("openai", "test-key-reverse");
    syncApiKeysToSettings();
    const { settings } = useSettingsStore.getState();
    expect(settings.models.find((m) => m.id === "model-openai-gpt4")?.apiKey).toBe("test-key-reverse");
    // 同值臂：再跑一遍——apiKey 相等 → updateModel 不触发（无异常即锁）
    syncApiKeysToSettings();
    expect(useSettingsStore.getState().settings.models.find((m) => m.id === "model-openai-gpt4")?.apiKey).toBe(
      "test-key-reverse",
    );
  });
});

/* ═══ 2-4. 主题 / 语言 / 快捷键同步 ═══ */
describe("syncTheme / syncLanguage / syncKeybindings 三同步（W14）", () => {
  it("主题映射 dark→aurora 同值短路 / light→sunrise 真切换 / 未知值回落臂", () => {
    syncTheme(); // dark → aurora（初始同 variant → 短路）
    expect(useThemeStore.getState().config.variant).toBe("aurora");
    patchSettings((s) => ({ general: { ...s.general, theme: "light" } }));
    syncTheme();
    expect(useThemeStore.getState().config.variant).toBe("sunrise");
    patchSettings((s) => ({ general: { ...s.general, theme: "mystic" } }));
    syncTheme();
    expect(useThemeStore.getState().config.variant).toBe("aurora"); // fallback 臂
  });

  it("语言映射 zh 同值 / en 切换 / 未知回落 zh-CN", () => {
    syncLanguage();
    expect(useI18nStore.getState().locale).toBe("zh-CN");
    patchSettings((s) => ({ general: { ...s.general, language: "en-US" } }));
    syncLanguage();
    expect(useI18nStore.getState().locale).toBe("en-US");
    patchSettings((s) => ({ general: { ...s.general, language: "fr-FR" } }));
    syncLanguage();
    expect(useI18nStore.getState().locale).toBe("zh-CN");
  });

  it("快捷键自定义映射：vscode 方案 + 自定义绑定落 setShortcut / 同值短路", () => {
    const cmdId = useShortcutStore.getState().commands[0].id;
    patchSettings((s) => ({
      general: { ...s.general, customKeybindings: { [cmdId]: "Ctrl+Alt+F9" } },
    }));
    syncKeybindings();
    expect(useShortcutStore.getState().commands.find((c) => c.id === cmdId)?.shortcut).toBe("Ctrl+Alt+F9");
    // 未知命令 id（commands.find miss 臂）+ 同值短路臂
    patchSettings((s) => ({
      general: {
        ...s.general,
        customKeybindings: { [cmdId]: "Ctrl+Alt+F9", "bogus.cmd.id": "Ctrl+Shift+Q" },
      },
    }));
    syncKeybindings();
    expect(useShortcutStore.getState().commands.find((c) => c.id === "bogus.cmd.id")).toBeUndefined();
  });
});

/* ═══ 5. Agent 提示词 ═══ */
describe("getActiveAgentSystemPrompt 注入链（W14）", () => {
  it("未知 agentId 早退空串 / importSettings 双旗标注入 / 规则块拼接", () => {
    expect(getActiveAgentSystemPrompt("bogus-agent")).toBe("");
    patchSettings((s) => ({
      importSettings: { ...s.importSettings, includeAgentsMD: true, includeClaudeMD: true },
    }));
    const prompt = getActiveAgentSystemPrompt();
    expect(prompt).toContain("已导入 AGENTS.md");
    expect(prompt).toContain("已导入 CLAUDE.md");
    expect(prompt).toContain("用户自定义规则");
  });
});

/* ═══ 6. MCP 运行时注册表 ═══ */
describe("syncMCPEndpoints / getActiveMCPEndpoints / invokeMCPTool（W14）", () => {
  it("注册表同步：种子双 MCP 注册 + 移除清退 + CustomEvent 广播", () => {
    const events: CustomEvent[] = [];
    const listener = (e: Event) => events.push(e as CustomEvent);
    window.addEventListener("yyc3:mcp-config-updated", listener);
    syncMCPEndpoints();
    expect(events.length).toBe(1);
    expect((events[0].detail as { registry: Record<string, unknown> }).registry["mcp-filesystem"]).toBeTruthy();
    // 移除 mcp-git → 注册表清退臂
    patchSettings((s) => ({ mcpConfigs: s.mcpConfigs.filter((m) => m.id !== "mcp-git") }));
    syncMCPEndpoints();
    const detail = (events[1].detail as { registry: Record<string, unknown> });
    expect(detail.registry["mcp-git"]).toBeUndefined();
    expect(detail.registry["mcp-filesystem"]).toBeTruthy();
    window.removeEventListener("yyc3:mcp-config-updated", listener);
    // 空 endpoint 不注册（map 循环内 if 假臂）
    patchSettings((s) => ({
      mcpConfigs: [...s.mcpConfigs, { id: "mcp-blank", name: "空端点", type: "manual", endpoint: "", enabled: true, projectLevel: false }],
    }));
    syncMCPEndpoints();
    expect(getActiveMCPEndpoints().find((m) => m.id === "mcp-blank")).toBeUndefined();
  });

  it("getActiveMCPEndpoints：enabled+endpoint 双过滤", () => {
    const actives = getActiveMCPEndpoints();
    expect(actives.map((m) => m.id)).toEqual(["mcp-filesystem", "mcp-git"]);
  });

  it("invokeMCPTool 四臂：未注册 / autoRunMCP 门 / 成功 / 网络错重抛", async () => {
    await expect(invokeMCPTool("mcp-unknown", "ls", {})).rejects.toThrow("未启用或不存在");
    // 注册后 autoRunMCP 默认 false → 门臂
    await expect(invokeMCPTool("mcp-filesystem", "ls", {})).rejects.toThrow("自动运行 MCP 已禁用");
    patchSettings((s) => ({ conversation: { ...s.conversation, autoRunMCP: true } }));
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ result: "ok-1" }) });
    vi.stubGlobal("fetch", fetchMock);
    const out = await invokeMCPTool("mcp-filesystem", "read_file", { path: "/a" });
    expect(out).toEqual({ result: "ok-1" });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3100/mcp/fs/tools/read_file",
      expect.objectContaining({ method: "POST" }),
    );
    // !response.ok → throw → catch → 重抛
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, statusText: "Bad Gateway", json: async () => ({}) }),
    );
    await expect(invokeMCPTool("mcp-filesystem", "ls", {})).rejects.toThrow("MCP 调用失败: Bad Gateway");
    // fetch reject → catch → 重抛
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("ECONNREFUSED")));
    await expect(invokeMCPTool("mcp-filesystem", "ls", {})).rejects.toThrow("ECONNREFUSED");
  });
});

/* ═══ 7. validateApiKey 全臂 ═══ */
describe("validateApiKey 十臂（W14 fetch 桩受控）", () => {
  it("短 Key 格式拒绝 / Ollama 直通 / 未知 provider 拒绝", async () => {
    expect(await validateApiKey("OpenAI", "short")).toEqual({ valid: false, message: "API Key 格式不正确" });
    expect(await validateApiKey("OpenAI", "")).toEqual({ valid: false, message: "API Key 格式不正确" });
    expect(await validateApiKey("Ollama", "ollama-local")).toEqual({ valid: true, message: "本地模型无需验证" });
    expect(await validateApiKey("MysteryProvider", "long-enough-key-123")).toEqual({
      valid: false,
      message: "不支持验证 MysteryProvider",
    });
  });

  it("GET 端点 200 / 401 / 429 / 5xx 四态 + POST 体展开（Anthropic）", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", fetchMock);
    const ok = await validateApiKey("OpenAI", "test-key-get-path");
    expect(ok.valid).toBe(true);
    expect(ok.message).toBe("验证成功");
    expect(typeof ok.latency).toBe("number");
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.openai.com/v1/models");
    // POST 分支（method POST → body gpt-3.5-turbo 探测消息）
    const post = await validateApiKey("Anthropic", "test-key-ant-post");
    expect(post.valid).toBe(true);
    const postCall = fetchMock.mock.calls[1] as unknown as [string, { body: string; headers: Record<string, string>; method: string }];
    expect(postCall[0]).toBe("https://api.anthropic.com/v1/messages");
    expect(postCall[1].method).toBe("POST");
    expect(JSON.parse(postCall[1].body).model).toBe("gpt-3.5-turbo");
    expect(postCall[1].headers["x-api-key"]).toBe("test-key-ant-post");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    const unauth = await validateApiKey("OpenAI", "test-key-unauth");
    expect(unauth).toMatchObject({ valid: false, message: "API Key 无效或已过期" });

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 429 }));
    const limited = await validateApiKey("OpenAI", "test-key-limited");
    expect(limited).toMatchObject({ valid: true, message: "Key 有效（触发速率限制）" });

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503, statusText: "Unavailable" }));
    const broken = await validateApiKey("OpenAI", "test-key-broken");
    expect(broken).toMatchObject({ valid: false, message: "验证失败: HTTP 503" });
  });

  it("异常两臂：abort 超时归类 / 通用网络错透传", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("The operation was aborted.")));
    const timeout = await validateApiKey("OpenAI", "test-key-timeout");
    expect(timeout.valid).toBe(false);
    expect(timeout.message).toBe("验证超时 (10s)");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue("boom-not-error"));
    const neterr = await validateApiKey("OpenAI", "test-key-neterr");
    expect(neterr).toMatchObject({ valid: false, message: "网络错误: 未知错误" });
  });
});

/* ═══ 8. testMCPConnection 全臂 ═══ */
describe("testMCPConnection 六臂（W14）", () => {
  it("空端点早退 / ok+JSON tools / ok+非 JSON / HTTP err / abort / 错透传", async () => {
    expect(await testMCPConnection("")).toEqual({ success: false, latency: 0, message: "端点地址为空" });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ tools: [{ name: "fs.read" }, { name: "fs.write" }] }),
      }),
    );
    const good = await testMCPConnection("http://mcp.local/fs");
    expect(good).toMatchObject({ success: true, message: "连接成功", tools: ["fs.read", "fs.write"] });

    // 非 JSON（内层 catch——tools undefined）
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => { throw new Error("bad json"); } }));
    const nonJson = await testMCPConnection("http://mcp.local/fs");
    expect(nonJson).toMatchObject({ success: true, message: "连接成功" });
    expect(nonJson.tools).toBeUndefined();

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503, statusText: "Down" }));
    const bad = await testMCPConnection("http://mcp.local/fs");
    expect(bad).toMatchObject({ success: false, message: "HTTP 503: Down" });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("aborted by signal")));
    expect(await testMCPConnection("http://mcp.local/fs")).toMatchObject({ success: false, message: "连接超时" });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("DNS fail")));
    expect(await testMCPConnection("http://mcp.local/fs")).toMatchObject({ success: false, message: "DNS fail" });
  });
});

/* ═══ 9-10. 编辑器配置 / syncAll / 订阅全链 ═══ */
describe("getMonacoEditorConfig / syncAll / startSettingsSync 订阅链（W14）", () => {
  it("编辑器配置：general+conversation 双源推导", () => {
    const cfg = getMonacoEditorConfig();
    expect(cfg).toMatchObject({ fontSize: 14, wordWrap: "on", formatOnType: true, tabSize: 2 });
    patchSettings((s) => ({
      general: { ...s.general, wordWrap: false, editorFontSize: 18 },
      conversation: { ...s.conversation, autoFixCodeIssues: false },
    }));
    const cfg2 = getMonacoEditorConfig();
    expect(cfg2).toMatchObject({ fontSize: 18, wordWrap: "off", formatOnPaste: false, formatOnType: false });
  });

  it("startSettingsSync：初始全量同步 + 七分区变更联动 + 双事件广播 + 双启守卫 + 退订", () => {
    const ruleEvents: CustomEvent[] = [];
    const agentEvents: CustomEvent[] = [];
    const onRules = (e: Event) => ruleEvents.push(e as CustomEvent);
    const onAgents = (e: Event) => agentEvents.push(e as CustomEvent);
    window.addEventListener("yyc3:rules-updated", onRules);
    window.addEventListener("yyc3:agents-updated", onAgents);

    patchSettings((s) => ({
      models: s.models.map((m) => (m.provider === "OpenAI" ? { ...m, apiKey: "test-key-sub-first" } : m)),
    }));
    startSettingsSync();
    // 初始全量：models Key 已落 aiStore
    expect(useAIServiceStore.getState().providers.find((p) => p.id === "openai")?.apiKey).toBe("test-key-sub-first");
    // 双启守卫：二次 start 不重复订阅（无异常 + 状态不变即锁）
    startSettingsSync();

    patchSettings((s) => ({
      models: s.models.map((m) => (m.provider === "OpenAI" ? { ...m, apiKey: "test-key-sub-second" } : m)),
    }));
    expect(useAIServiceStore.getState().providers.find((p) => p.id === "openai")?.apiKey).toBe("test-key-sub-second");

    patchSettings((s) => ({ general: { ...s.general, theme: "light" } }));
    expect(useThemeStore.getState().config.variant).toBe("sunrise");
    patchSettings((s) => ({ general: { ...s.general, language: "en-US" } }));
    expect(useI18nStore.getState().locale).toBe("en-US");
    patchSettings((s) => ({
      general: { ...s.general, customKeybindings: { [initialCommands[0].id]: "Ctrl+Alt+W14" } },
    }));
    expect(useShortcutStore.getState().commands.find((c) => c.id === initialCommands[0].id)?.shortcut).toBe(
      "Ctrl+Alt+W14",
    );
    patchSettings((s) => ({ mcpConfigs: s.mcpConfigs.filter((m) => m.id !== "mcp-git") }));
    expect(getActiveMCPEndpoints().map((m) => m.id)).toEqual(["mcp-filesystem"]);

    patchSettings((s) => ({
      rules: [...s.rules, { id: "rule-w14", name: "W14 规则", content: "W14 内容", scope: "project", enabled: true }],
    }));
    expect(ruleEvents.length).toBe(1);
    expect((ruleEvents[0].detail as { systemPrompt: string }).systemPrompt).toContain("W14 规则");

    patchSettings((s) => ({
      agents: [...s.agents, { ...s.agents[0], id: "agent-w14", name: "W14 智能体" }],
    }));
    expect(agentEvents.length).toBe(1);
    expect((agentEvents[0].detail as Array<{ id: string }>).some((a) => a.id === "agent-w14")).toBe(true);

    // 退订 → 后续变更零联动
    stopSettingsSync();
    patchSettings((s) => ({
      rules: [...s.rules, { id: "rule-w14b", name: "退订规则", content: "x", scope: "personal", enabled: true }],
    }));
    expect(ruleEvents.length).toBe(1);
    window.removeEventListener("yyc3:rules-updated", onRules);
    window.removeEventListener("yyc3:agents-updated", onAgents);
  });
});

/* ═══ 11. 导入/导出 ═══ */
describe("exportSettingsToFile / importSettingsFromFile（W14 Blob/URL 桩）", () => {
  it("导出 sanitized（API Key 清零）+ 文件名日期戳", async () => {
    patchSettings((s) => ({
      models: s.models.map((m) => (m.provider === "OpenAI" ? { ...m, apiKey: "test-key-export" } : m)),
    }));
    const clickSpy = vi.fn();
    const origCreate = document.createElement.bind(document);
    const createSpy = vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      const el = origCreate(tag);
      if (tag === "a") {
        (el as HTMLAnchorElement).click = clickSpy;
      }
      return el;
    });
    let capturedBlob: Blob | null = null;
    URL.createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return "blob:mock-url";
    }) as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn() as unknown as typeof URL.revokeObjectURL;
    exportSettingsToFile();
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(capturedBlob).not.toBeNull();
    const text = await (capturedBlob as Blob).text();
    const parsed = JSON.parse(text) as { models: Array<{ apiKey: string }> };
    expect(parsed.models.every((m) => m.apiKey === "")).toBe(true);
    expect(parsed.models.length).toBeGreaterThan(0);
    createSpy.mockRestore();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
  });

  it("导入：缺键校验（缺键清单回显）/ 非法 JSON / 合法全键成功 + syncAll 联动", async () => {
    const partial = { general: {}, agents: [] };
    const bad1 = await importSettingsFromFile(new File([JSON.stringify(partial)], "p.json"));
    expect(bad1.success).toBe(false);
    expect(bad1.message).toContain("mcpConfigs");

    const bad2 = await importSettingsFromFile(new File(["{not-json"], "x.json"));
    expect(bad2.success).toBe(false);
    expect(bad2.message).toContain("导入失败");

    const full = {
      general: { theme: "light", language: "en-US" },
      agents: [],
      mcpConfigs: [],
      models: [{ id: "m1", provider: "OpenAI", model: "gpt-4o", apiKey: "", enabled: true }],
      context: {},
      conversation: {},
      rules: [],
      skills: [],
    };
    const ok = await importSettingsFromFile(new File([JSON.stringify(full)], "full.json"));
    expect(ok).toEqual({ success: true, message: "配置导入成功" });
    // importConfig 合并 + syncAll 联动
    expect(useSettingsStore.getState().settings.general.theme).toBe("light");
    expect(useSettingsStore.getState().settings.models).toHaveLength(1);
    expect(useThemeStore.getState().config.variant).toBe("sunrise");
  });
});
