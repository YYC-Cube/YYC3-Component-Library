/**
 * @file aiServiceStore.test.ts
 * @description AI 服务层 store 单元测试 — Provider/Model 增删改启停/活跃切换链/API Key 校验臂/成本分币种汇总
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-05
 * @updated 2026-12-05
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, unit, ai-service-store, provider, model, cost
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { useAIServiceStore } from "../../stores/aiServiceStore";
import type { AIModelConfig } from "../../stores/aiServiceStore";

const newModel = (over: Partial<AIModelConfig> = {}): AIModelConfig => ({
  id: "test-model",
  name: "test-model",
  displayName: "测试模型",
  type: "chat",
  contextLength: 8192,
  maxTokens: 2048,
  enabled: true,
  parameters: { temperature: 0.7, topP: 0.9, frequencyPenalty: 0, presencePenalty: 0 },
  capabilities: ["chat"],
  ...over,
});

describe("aiServiceStore", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 复位活跃指向 + 监控数据（persist 不落 metrics/errors/cost）
    useAIServiceStore.setState({
      activeProviderId: "openai",
      activeModelId: "gpt-4-turbo",
      errors: [],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /* ─── 预设 ─── */
  describe("预设 Providers", () => {
    it("应含 6 家预设（5 云 + 1 本地）且 id 唯一", () => {
      const s = useAIServiceStore.getState();
      expect(s.providers).toHaveLength(6);
      expect(s.providers.filter((p) => p.type === "cloud")).toHaveLength(5);
      expect(s.providers.filter((p) => p.type === "local")).toHaveLength(1);
      expect(new Set(s.providers.map((p) => p.id)).size).toBe(6);
    });

    it("初始活跃为 openai + gpt-4-turbo", () => {
      const s = useAIServiceStore.getState();
      expect(s.activeProviderId).toBe("openai");
      expect(s.activeModelId).toBe("gpt-4-turbo");
    });

    it("三开关默认全开", () => {
      const s = useAIServiceStore.getState();
      expect(s.detectionEnabled).toBe(true);
      expect(s.cacheEnabled).toBe(true);
      expect(s.rateLimitEnabled).toBe(true);
    });
  });

  /* ─── Provider 管理 ─── */
  describe("Provider 管理", () => {
    it("addProvider/editProvider/removeProvider 增改删全链", () => {
      const s = useAIServiceStore.getState();
      const custom = { ...s.providers[0], id: "custom-p", name: "custom", displayName: "自定义" };
      s.addProvider(custom);
      expect(useAIServiceStore.getState().providers).toHaveLength(7);

      useAIServiceStore.getState().editProvider({ ...custom, displayName: "改名" });
      expect(useAIServiceStore.getState().getProvider("custom-p")?.displayName).toBe("改名");

      useAIServiceStore.getState().removeProvider("custom-p");
      expect(useAIServiceStore.getState().providers).toHaveLength(6);
    });

    it("toggleProvider 应翻转 enabled", () => {
      const s = useAIServiceStore.getState();
      expect(s.getProvider("openai")?.enabled).toBe(true);
      s.toggleProvider("openai");
      expect(useAIServiceStore.getState().getProvider("openai")?.enabled).toBe(false);
      useAIServiceStore.getState().toggleProvider("openai");
      expect(useAIServiceStore.getState().getProvider("openai")?.enabled).toBe(true);
    });

    it("setActiveProvider 应联动选首个 enabled chat 模型", () => {
      useAIServiceStore.getState().setActiveProvider("anthropic");
      const s = useAIServiceStore.getState();
      expect(s.activeProviderId).toBe("anthropic");
      expect(s.activeModelId).toBe("claude-3-opus");
    });

    it("setActiveProvider 无 enabled chat 模型应保留原模型（|| 分支）", () => {
      // 禁掉 anthropic 全部 chat 模型后切换
      const anthropic = useAIServiceStore.getState().getProvider("anthropic")!;
      useAIServiceStore.getState().editProvider({
        ...anthropic,
        models: anthropic.models.map((m) => ({ ...m, enabled: false })),
      });
      useAIServiceStore.getState().setActiveProvider("anthropic");
      const s = useAIServiceStore.getState();
      expect(s.activeProviderId).toBe("anthropic");
      expect(s.activeModelId).toBe("gpt-4-turbo"); // 保留
    });
  });

  /* ─── Model 管理 ─── */
  describe("Model 管理", () => {
    it("addModel/editModel/removeModel 三链", () => {
      const s = useAIServiceStore.getState();
      s.addModel("openai", newModel());
      expect(s.getProvider("openai")?.models.some((m) => m.id === "test-model")).toBe(true);

      useAIServiceStore.getState().editModel("openai", newModel({ displayName: "改名" }));
      expect(useAIServiceStore.getState().getProvider("openai")?.models.find((m) => m.id === "test-model")?.displayName).toBe("改名");

      useAIServiceStore.getState().removeModel("openai", "test-model");
      expect(useAIServiceStore.getState().getProvider("openai")?.models.some((m) => m.id === "test-model")).toBe(false);
    });

    it("toggleModel 应翻转模型 enabled", () => {
      const s = useAIServiceStore.getState();
      s.toggleModel("openai", "gpt-4-turbo");
      expect(s.getProvider("openai")?.models.find((m) => m.id === "gpt-4-turbo")?.enabled).toBe(false);
    });

    it("setActiveModel 应更新活跃模型", () => {
      useAIServiceStore.getState().setActiveModel("gpt-3.5-turbo");
      expect(useAIServiceStore.getState().activeModelId).toBe("gpt-3.5-turbo");
    });
  });

  /* ─── API Key ─── */
  describe("API Key", () => {
    it("setApiKey 应写入指定 provider", () => {
      useAIServiceStore.getState().setApiKey("openai", "sk-test-1234567890");
      expect(useAIServiceStore.getState().getProvider("openai")?.apiKey).toBe("sk-test-1234567890");
    });

    it("validateApiKey 无 provider 应 false（守卫分支）", async () => {
      expect(await useAIServiceStore.getState().validateApiKey("ghost")).toBe(false);
    });

    it("validateApiKey 空 key 应 false（守卫分支）", async () => {
      useAIServiceStore.getState().setApiKey("openai", "");
      expect(await useAIServiceStore.getState().validateApiKey("openai")).toBe(false);
    });

    it("validateApiKey 短 key（≤10）应 false", async () => {
      useAIServiceStore.getState().setApiKey("openai", "short");
      const p = useAIServiceStore.getState().validateApiKey("openai");
      await vi.advanceTimersByTimeAsync(900);
      expect(await p).toBe(false);
    });

    it("validateApiKey 长 key（>10）应 true", async () => {
      useAIServiceStore.getState().setApiKey("openai", "sk-very-long-key-value");
      const p = useAIServiceStore.getState().validateApiKey("openai");
      await vi.advanceTimersByTimeAsync(900);
      expect(await p).toBe(true);
    });
  });

  /* ─── 监控 ─── */
  describe("监控", () => {
    it("refreshMetrics 应重生成 metrics 与 costEntries", () => {
      const before = useAIServiceStore.getState().metrics.length;
      expect(before).toBeGreaterThan(0);
      useAIServiceStore.getState().refreshMetrics();
      const after = useAIServiceStore.getState();
      expect(after.metrics.length).toBe(before);
      expect(after.costEntries.length).toBeGreaterThan(0);
    });

    it("addErrorRecord 应补 id/时间戳", () => {
      useAIServiceStore.getState().addErrorRecord({
        providerId: "openai", modelId: "gpt-4-turbo", errorType: "network",
        errorMessage: "ECONNREFUSED", count: 1, suggestions: ["检查网络"],
      });
      const err = useAIServiceStore.getState().errors[0];
      expect(err.id).toBeTruthy();
      expect(err.timestamp).toBeGreaterThan(0);
      expect(err.errorType).toBe("network");
    });

    it("addErrorRecord 五类 errorType 枚举可用", () => {
      const s = useAIServiceStore.getState();
      const types = ["network", "api", "rate_limit", "authentication", "unknown"] as const;
      types.forEach((errorType) => s.addErrorRecord({ providerId: "p", modelId: "m", errorType, errorMessage: "e", count: 1, suggestions: [] }));
      expect(useAIServiceStore.getState().errors.map((e) => e.errorType)).toEqual([...types]);
    });

    it("clearErrors 应清空错误表", () => {
      useAIServiceStore.getState().addErrorRecord({ providerId: "p", modelId: "m", errorType: "api", errorMessage: "e", count: 1, suggestions: [] });
      useAIServiceStore.getState().clearErrors();
      expect(useAIServiceStore.getState().errors).toEqual([]);
    });

    it("三个 toggle 应各自翻转", () => {
      const s = useAIServiceStore.getState();
      s.toggleDetection();
      s.toggleCache();
      s.toggleRateLimit();
      const after = useAIServiceStore.getState();
      expect(after.detectionEnabled).toBe(false);
      expect(after.cacheEnabled).toBe(false);
      expect(after.rateLimitEnabled).toBe(false);
    });
  });

  /* ─── 辅助查询 ─── */
  describe("辅助查询", () => {
    it("getProvider 未知 id 返回 undefined", () => {
      expect(useAIServiceStore.getState().getProvider("ghost")).toBeUndefined();
    });

    it("getActiveProvider/getActiveModel 应返回当前活跃对", () => {
      const s = useAIServiceStore.getState();
      expect(s.getActiveProvider()?.id).toBe("openai");
      expect(s.getActiveModel()?.id).toBe("gpt-4-turbo");
    });

    it("getTotalCost 应按 USD/CNY 分币种汇总", () => {
      useAIServiceStore.setState({
        costEntries: [
          { providerId: "a", modelId: "m", inputTokens: 0, outputTokens: 0, cost: 1.5, currency: "USD", timestamp: 0 },
          { providerId: "b", modelId: "m", inputTokens: 0, outputTokens: 0, cost: 2.5, currency: "USD", timestamp: 0 },
          { providerId: "c", modelId: "m", inputTokens: 0, outputTokens: 0, cost: 7, currency: "CNY", timestamp: 0 },
        ],
      });
      expect(useAIServiceStore.getState().getTotalCost()).toEqual({ usd: 4, cny: 7 });
    });
  });
});
