// ============================================================
// YYC³（YanYuCloudCube™ · 注册商标）
// 言启象限 | 语枢未来 · Words Initiate Quadrants, Language Serves as Core for Future
// ============================================================
// Copyright (c) 2026 YanYuCloudCube™（YYC³）| admin@0379.email
// ============================================================
// @File    : index.ts · @yyc3/lib 桶文件（首批滚动抽取 · 2026-11-04）
// 源（D0 权威副本）：/Users/yanyu/YYC3-Knowledge-Base/YYC3-UI-8/
//   yyc3-reusable-components/packages/utils（零依赖工具函数）
// 本批范围：date / string / validation / data / color（B2#4 闭环：误报复核定性成立后补入）
// 后续批次：hooks / types / error-handling / i18n 等 28 包功能库甄别并入
// ============================================================

// ============================================================
// A3 移交批次（2026-11-07）：88 区 yyc3-shared-packages utils(cn) 并入
// 源（D0 权威副本）：/Volumes/Development/YYC3-88/yyc3-shared-packages/packages/utils/src/utils.ts
// 消费方迁移指引（RETIREMENT-PLAN）：`@yyc3/utils` → `@yyc3/lib`
// ============================================================

// className 合并器（shadcn 惯例 cn，家族多数派规范件）
export { cn } from './utils/cn';

// Color utilities（B2#4 闭环：Mimosa 误报复核定性成立后补入，exec→match 等价改写登记）
export { hexToRgb, hexToRgba, isDarkColor, getContrastColor } from './utils/color';

// Date utilities
export { getGreeting, getHourlyCare, formatDate, getRelativeTime, isToday, isThisWeek } from './utils/date';

// String utilities
export {
  truncate,
  capitalize,
  camelToKebab,
  kebabToCamel,
  randomString,
  uuid,
  interpolate,
  escapeHtml,
  unescapeHtml,
  isBlank,
  removeWhitespace,
  truncateByWords,
  slugify,
} from './utils/string';

// Validation utilities（类型保护）
export {
  isString,
  isNumber,
  isBoolean,
  isObject,
  isArray,
  isDate,
  isEmail,
  isURL,
  validateConfig,
  deepMerge,
  cleanObject,
} from './utils/validation';

// Data utilities
export { getMember, getDataSummary, deepClone, unique, groupBy, chunk } from './utils/data';

// ============================================================
// B2a 批次（2026-11-04）：types / hooks / i18n
// 源（D0 权威副本）：UI-8/yyc3-reusable-components/packages/{types,hooks,i18n}
// ============================================================

// Types（错误/用户/i18n/组件状态）
export type {
  ErrorCategory, ErrorSeverity, ErrorBoundaryLevel, AppError, ErrorStats,
  UserRole, AppUser, AppSession, AuthContextValue,
  Locale, LocaleInfo, I18nContextValue, I18nMessages,
  LoadingState, ComponentStatus,
} from './types';
export type { AsyncState } from './types';

// Hooks
export { useToggle } from './hooks/useToggle';
export { useClickOutside } from './hooks/useClickOutside';
export {
  useMediaQuery, useIsMobile, useIsTablet, useIsDesktop, useIsDarkMode, useIsReducedMotion,
} from './hooks/useMediaQuery';
export { useLocalStorage } from './hooks/useLocalStorage';
export { useDebounce, useDebouncedCallback } from './hooks/useDebounce';
export { useWindowSize, useWindowWidth, useWindowHeight } from './hooks/useWindowSize';
export { I18nProvider, I18nContext, useI18n } from './hooks/useI18n';
export type { I18nProviderProps } from './hooks/useI18n';

// i18n 翻译器
export {
  createTranslator, mergeMessages, validateMessages, extractKeys, checkConsistency,
} from './i18n/translator';

// ============================================================
// services 真身（lib services 真身批次 · 2026-11-06）
// 源（D0 权威副本）：/Users/yanyu/YYC3-Knowledge-Base/YYC3-UI-9/YYC-cloud-platform/lib/{services,contexts}
// 10 件 ~5,183 行零外部依赖闭包；桩层全部退役
// ============================================================

// 语音服务（识别/合成/多语言管理）
export {
  SpeechRecognitionService, SpeechSynthesisService, MultiLanguageSpeechManager,
  speechRecognitionService, speechSynthesisService, multiLanguageSpeechManager,
} from './services/speech-service';
export type {
  SpeechRecognitionOptions, SpeechSynthesisOptions, VoiceCommand,
  SpeechRecognitionResult, VoiceProfile,
} from './services/speech-service';

// NLP 处理器
export { NLPProcessor, nlpProcessor } from './services/nlp-processor';
export type { NLPResult, Entity, IntentPattern } from './services/nlp-processor';

// 语音命令引擎
export { VoiceCommandEngine, voiceCommandEngine } from './services/voice-command-engine';
export type { CommandPattern, CommandParameter, CommandMatch, VoiceContext } from './services/voice-command-engine';

// 移动端服务
export { useDeviceDetection, useTouchDetection, usePwaInstall, useGestures } from './services/mobile-service';
export type { MobileDetectionOptions } from './services/mobile-service';

// 可视化服务
export {
  useDataset, dataTransformers, chartThemes, chartUtils, defaultChartOptions,
} from './services/visualization-service';
export type {
  ChartType, InteractionType, ChartOptions, ChartAnnotation,
  ChartData, DataPoint, DataSeries, DatasetOptions,
} from './services/visualization-service';

// 图表语音控制
export {
  ChartVoiceControlService, ChartVoiceControlManager, chartVoiceControlManager,
} from './services/chart-voice-control';
export type { ChartVoiceControlOptions, ChartDataSpeechOptions } from './services/chart-voice-control';

// Ollama 服务
export { OllamaService, ollamaService } from './services/ollama-service';
export type {
  OllamaModelInfo, OllamaGenerateParams, OllamaResponse, OllamaEmbeddingResponse,
} from './services/ollama-service';

// AI 助手服务
export { AIAssistantService, aiAssistantService } from './services/ai-assistant-service';
export type {
  Message, Conversation, ConversationContext, ConversationSettings,
  UserProfile, ToolCall, Attachment, Reaction, AIProvider,
} from './services/ai-assistant-service';

// 上下文（Provider 模式，源 contexts/ 布局保留）
export { OllamaProvider, useOllama } from './contexts/ollama-context';
export { AIAssistantProvider, useAIAssistant } from './contexts/ai-assistant-context';

// ============================================================
// B2b 批次（2026-11-04）：error-handling
// 源（D0 权威副本）：UI-8/yyc3-reusable-components/packages/error-handling
// ============================================================

// 平台错误过滤器
export {
  PlatformErrorFilter,
  createFigmaErrorFilter,
  isPlatformError,
} from './error-handling/platform-error-filter';
export type { FilterRule, ErrorContext } from './error-handling/platform-error-filter';

// 错误处理器
export {
  ErrorHandler,
  LocalStorageErrorStorage,
  getErrorHandler,
  captureError,
  getErrorLog,
  getErrorStats,
  clearErrorLog,
  trySafe,
  trySafeSync,
} from './error-handling/error-handler';
export type { ErrorStorage, ErrorHandlerConfig } from './error-handling/error-handler';

// ============================================================
// J4 批次（2026-11-07）：行业适配 core（adapters.industry）
// 源（D0 权威副本）：99 区 apps/yyc3-futuristic-dashboard/lib/industry-adapter.ts
// 行业配置本体在域包：@yyc3/{education,medical,financial,business}（注册制，core 零配置）
// ============================================================
export {
  registerIndustryConfigs,
  getIndustryConfig,
  getAllIndustries,
  generateIndustryMetrics,
  getIndustryHighScores,
  getIndustryStandards,
} from './adapters/industry';
export type {
  IndustryType,
  IndustryDomain,
  IndustryConfig,
  IndustryConfigRegistry,
  IndustryHighScores,
  IndustryMetric,
  DashboardLayout,
  WidgetConfig,
  AIModelConfig,
  PerformanceConfig,
  AvailabilityConfig,
  SecurityConfig,
  IntelligenceConfig,
  EfficiencyConfig,
  StandardsConfig,
} from './adapters/industry';

// ============================================================
// services 批次三（S3 管理域滚动批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-Clube-Management-System/lib/{services,utils}
// 支付/通知/数据分析三件通用管理后台服务（零 SDK 模拟骨架，网关配置注入制）
// + mock-db 数组型模拟库（yyc3_mock_ 键空间隔离）
// ============================================================
export {
  createPayment,
  queryPaymentStatus,
  handlePaymentCallback,
  refundPayment,
  configurePaymentGateways,
  PaymentType,
  PaymentStatus,
} from './services/payment-service';
export type {
  Payment,
  PaymentCallback,
  PaymentGatewayConfig,
} from './services/payment-service';
export {
  createNotification,
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  notifyOrderCreated,
  notifyPaymentSuccess,
  notifyLowStock,
  NotificationType,
} from './services/notification-service';
export type { Notification } from './services/notification-service';
export {
  getRevenueTrend,
  getCategorySales,
  getTopProducts,
  getMemberGrowth,
  predictRevenue,
} from './services/analytics-service';
export type {
  AnalyticsData,
  TrendData,
  CategorySales,
  AnalyticsOrder,
  AnalyticsProduct,
} from './services/analytics-service';
export { mockDB } from './utils/mock-db';

// ============================================================
// services 批次四（S3 管理域滚动批·续批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-Clube-Management-System/lib/ai
// AI 客服骨架（知识库关键词匹配）+ 动态定价引擎（零 SDK 模拟算法）
// ============================================================
export { AIChatbot, aiChatbot } from './services/chatbot-service';
export type { ChatbotMessage, ChatbotSession } from './services/chatbot-service';
export {
  DynamicPricingEngine,
  dynamicPricingEngine,
} from './services/dynamic-pricing-service';
export type {
  TimeSlot,
  RoomType,
  HistoricalData,
  DemandForecast,
  CompetitorPrice,
  PricingConstraints,
  OptimalPrice,
  PriceStrategy,
  PricingRule,
  Capacity,
  RevenueProjection,
} from './services/dynamic-pricing-service';

// ============================================================
// validations 批次一（S3 管理域滚动批·续批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-Clube-Management-System/lib/validations
// 会员/订单/商品三域表单 zod 校验规则（中文错误文案保留）
// ============================================================
export {
  memberSchema,
  rechargeSchema,
} from './validations/member';
export type {
  MemberFormData,
  RechargeFormData,
} from './validations/member';
export {
  orderItemSchema,
  orderSchema,
  OrderType,
} from './validations/order';
export type {
  OrderFormData,
} from './validations/order';
export {
  productSchema,
  productCategorySchema,
  productFlavorSchema,
} from './validations/product';
export type {
  ProductFormData,
  ProductCategoryFormData,
  ProductFlavorFormData,
} from './validations/product';

// ============================================================
// utils 基础件批次（S3 AI 域滚动批·通用基础件第一批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-AI-Family-Matrix/src/app/lib（89 舰队工作源，36/36 专项测试全绿）
// CRDT 原语 / TTL+LRU 缓存 / Web Crypto 加密存储 / 统一 BroadcastChannel / 跨标签页同步
// ============================================================
export { LWWRegister, GCounter, mergeState } from './utils/crdt';
export type { LWWRegisterEntry, MergeStrategy } from './utils/crdt';
export {
  CacheManager,
  createCache,
  getGlobalCache,
  clearAllGlobalCaches,
} from './utils/cache-manager';
export type { CacheOptions } from './utils/cache-manager';
export { encrypt, decrypt, isCryptoAvailable, secureStorage } from './utils/crypto-vault';
export {
  UNIFIED_SYNC_CHANNEL,
  getSharedChannel,
  broadcastSyncMessage,
  onUnifiedSync,
  postToChannel,
  closeChannel,
  closeAllChannels,
  broadcastAgentState,
  onAgentStateChange,
  broadcastInferenceState,
} from './utils/broadcast-channel';
export type {
  SyncDomain,
  UnifiedSyncMessage,
  AgentStateSyncMessage,
} from './utils/broadcast-channel';
export {
  initCrossTabSync,
  onCrossTabMessage,
  broadcastNodeUpdate,
  broadcastNodeAdd,
  broadcastNodeRemove,
  getTabId,
  destroyCrossTabSync,
} from './utils/cross-tab-sync';
export type { CrossTabSyncMessage, CrossTabMessageType } from './utils/cross-tab-sync';

// ============================================================
// utils 基础件批次二（S3 AI 域滚动批·通用基础件第二批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-AI-Family-Matrix/src/app/lib
// 存储迁移四式 / 网络配置与连接测试 / Canvas 性能注册表 / 本地存储工厂（事务+缓存+校验）
// ============================================================
export {
  migrateKey,
  migrateKeyWithMerge,
  migrateKeyAsArray,
  migrateRawString,
} from './utils/migrate-storage';
export {
  generateWsUrl,
  loadNetworkConfig,
  saveNetworkConfig,
  resetNetworkConfig,
  getLocalIP,
  getNetworkInterfaces,
  testWebSocketConnection,
  testHTTPConnection,
  DEFAULT_NETWORK_CONFIG,
} from './utils/network-utils';
export type {
  NetworkInterface,
  NetworkMode,
  NetworkConfig,
  ConnectionTestResult,
} from './utils/network-utils';
export { getCanvasPerf, setCanvasPerf } from './utils/canvas-perf-registry';
export type { CanvasPerfData } from './utils/canvas-perf-registry';
export { createLocalStore } from './utils/create-local-store';
export type {
  ValidationOutcome,
  LocalStore,
  Transaction,
  TransactionChange,
  CacheStats,
  StoreOptions,
} from './utils/create-local-store';

// ============================================================
// utils 基础件批次三（S3 AI 域滚动批·通用基础件第三批 · 2026-12-05）
// 源（D0 权威副本）：KB-UI YYC3-AI-Family-Matrix/src/app/lib/data-bus.ts（v2.0.0）
// DataBus 事件中枢（smartMerge/冲突解决 + WS 双向同步 + 离线队列 + 节流）
// 改造点：MergeStrategy→DataBusMergeStrategy（撞名改名）/NodeData 内联/env 日志剥离
// ============================================================
export {
  dataBus,
  mergeNodes,
  editNode,
  disconnectDataSync,
  connectDataSync,
} from './utils/data-bus';
export type {
  DataSource,
  DataBusMergeStrategy,
  DataChangeEvent,
  WSSyncConfig,
  WSMessage,
  WSConnectionState,
  NodeStatusType,
  NodeData,
} from './utils/data-bus';
