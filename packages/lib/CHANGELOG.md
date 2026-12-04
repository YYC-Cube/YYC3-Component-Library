# @yyc3/lib

## 0.5.0

### Minor Changes

- fea559a: S3 管理域滚动批（KB-UI Clube 源）：新增支付 / 通知 / 数据分析三件通用管理后台服务（零 SDK 模拟骨架，网关配置经 `configurePaymentGateways` 注入，lib 不绑 Next env）与 `mockDB` 数组型模拟库（`yyc3_mock_` 键空间隔离）；新件 istanbul 三项 98.91S / 93.33B / 100F 过铁律门；POSITIONING v1.1.0 确认 services 层入定位面。
- 062f965: S3 管理域滚动批·续批（KB-UI Clube 源）：新增 zod 校验层 `validations`（会员/充值/订单/商品/类目/口味六 schema，中文错误文案保留；OrderType 内联、PaymentType 与 services 单源复用）与 AI 两件（`AIChatbot` 知识库关键词客服骨架 + `DynamicPricingEngine` 动态定价引擎含 Proxy 懒单例）；`@yyc3/lib` 新增 `zod ^4.6.6` 直接依赖（与 ui/ai/music 严格同版单实例）；POSITIONING v1.2.0 校验层入定位面。
- b2228ec: S3 AI 域滚动批·通用基础件第一批（KB-UI YYC3-AI-Family-Matrix 源，89 舰队工作源）：新增 CRDT 原语（LWWRegister/GCounter/mergeState）、TTL+LRU CacheManager（含全局命名缓存）、Web Crypto AES-256-GCM crypto-vault（secureStorage 降级/回退制）、统一 BroadcastChannel 同步中枢（域路由 + 旧通道兼容）、跨标签页 cross-tab-sync；全部零外部 SDK（源 lib 135 件实测仅 1 件 supabase 耦合，本批五件零耦合）；真测试搬运 90 用例（源 lib 36/36 专项测试全绿谱系）+ 真双通道投递补臂，新件 istanbul 99.15S/94B/98.48F/99.57L；包级 97.2S/88.85B/97.27F/97.55L 三连升。

## 0.4.1

### Patch Changes

- **useDataset 死循环修复**（batch2 登记项闭环）：effect 依赖 fetchData 身份且 `isFetching` 在依赖数组内，拉取完成翻转身份形成「effect 自触发链」持续重拉；cache-first 命中路径 `setLastUpdated(new Date())` 每轮制造新对象强制 re-render——同步自触发死循环（batch2 只记录不触发的产品级隐患，修复前用例实证 worker SIGABRT）。最小修复双守卫：①请求键守卫（endpoint/page/pageSize/fetchPolicy 同键每挂载只由 effect 触发一次，refresh()/错误重试定时器直呼不受影响，换键放行）；②lastUpdated 稳定引用（缓存命中取缓存时间戳，同刻重复命中返回同一 Date 引用，Object.is bail-out）。副产物：loadMore/refresh 从外部真正可达（batch2 时代因自触发链常驻在飞而早退的结构限制随之解除）。
- 缓存命中 `lastUpdated` 语义修正：命中缓存的 lastUpdated = 数据真实入缓存时刻（此前恒为渲染时刻 new Date()）。
- 覆盖率：istanbul 全口径 96.60S / 87.59B / 96.62F / **97.01L**（修复后四项全数不回退：S +0.37 / B +0.07 / F +0.20 / L +0.38；新增 use-dataset 死循环专项 5 用例，2158 测试全绿）。

## 0.4.0

### Minor Changes

- services 真身批次：ai-assistant-service / visualization-service / chart-voice-control / voice-command-engine / speech-service 等服务层完备（regenerateResponse 独立重生成路径、toolCalls 结果回写 metadata、speech 降级桩三态补齐）。
- 覆盖率：istanbul 全口径 96.23S / **87.52B** / 96.42F / 96.63L（batch1+batch2 共 359 用例，越过 85% 铁律门）。

## 0.3.0

### Minor Changes

- utils ×6 域 / 7 hooks / i18n / error-handling / contexts ×2 / adapters 与 41 条 barrel 导出成型（0.2.0 → 0.3.0 服务层骨架批次，CHANGELOG 补录）。

## 0.2.0

### Minor Changes

- 997d58e: 新增 @yyc3/lib 共享功能库 v0.1.0：零依赖工具函数首批（date/string/validation/data，30+ 导出，18 测试）。源：UI-8 yyc3-reusable-components（D0 权威副本，首批滚动抽取）。
- ecc3e4e: B2b 批次：error-handling 全量并入——ErrorHandler（错误分类矩阵/LocalStorage 存储（满载重试）/全局监听（幂等+平台过滤）/统计聚合/trySafe·trySafeSync 安全包装器）+ PlatformErrorFilter（四类规则/Figma 预设）。61 用例全绿，覆盖率四门 90.08/79.25/85.98/92.64。源：UI-8 yyc3-reusable-components（D0 权威副本）。至此 @yyc3/lib 的源包（utils/hooks/types/i18n/error-handling）全部抽取完成。
