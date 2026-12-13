/**
 * @file w29-logic-toolkit-nlp.test.ts
 * @description 批次③W29 波长臂一——纯逻辑矿区直驱：
 *   tools/yyc3-emotion-reuse-toolkit 184S（复用分析器四路径评分/ROI 精算/配置生成器全分支/
 *   代码生成器脚手架/CLI 入口）+ core/yu NLPAnalyzer 158S（0% 面——初始化生命周期真缺环
 *   行为锁/输入验证四臂/实体与情感双语/意图四分支/置信度权重）。
 * 手法：静态类直驱无 mock（真链全离线）；NLPAnalyzer protected initialize 经 as any 触发
 *   （源码构造器不调用 initialize——语种/分析类型表恒空，未初始化即 UNSUPPORTED_LANGUAGE，
 *   W29 行为锁登记）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-13
 * @updated 2026-12-13
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, w29, toolkit, nlp, reusability, logic
 */
import { describe, it, expect, vi, afterEach } from 'vitest';

import {
  YYC3ReusabilityAnalyzer,
  YYC3ConfigGenerator,
  YYC3CodeGenerator,
  createYYC3EmotionApp,
  type ProjectRequirements,
} from '../tools/yyc3-emotion-reuse-toolkit';
import { createNLPAnalyzer, YYC3YuNLPAnalyzer } from '../core/yu/implementations/NLPAnalyzer';
import { YYC3AnalysisType, YYC3YuErrorCode } from '../core/yu/interfaces';
import type { YYC3YuInput } from '../core/yu/interfaces';

const silence = () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
};

afterEach(() => {
  vi.restoreAllMocks();
});

// ---------- 夹具 ----------

function req(partial: Partial<ProjectRequirements> = {}): ProjectRequirements {
  return {
    domain: 'education',
    userGroup: 'adults',
    interactions: ['text', 'voice'],
    scale: 'medium',
    timeline: 60,
    budget: 'medium',
    customization: 0.5,
    compliance: [],
    deployment: 'cloud',
    languages: ['zh-CN'],
    ...partial,
  };
}

function yuInput(content: unknown, partial: Partial<YYC3YuInput> = {}): YYC3YuInput {
  return {
    source: {
      processedContent: content,
      type: 'text' as never,
      timestamp: new Date(),
      processingTime: 1,
      success: true,
    },
    analysisType: [],
    ...partial,
  } as YYC3YuInput;
}

// ---------- YYC3ReusabilityAnalyzer ----------

describe('w29 emotion-reuse-toolkit YYC3ReusabilityAnalyzer', () => {
  it('场景复用画像：快周期+低定制+低预算+标准域 → scene-reuse 高置信', () => {
    const strategy = YYC3ReusabilityAnalyzer.analyzeRequirements(
      req({ timeline: 20, customization: 0.1, budget: 'low', domain: 'education' })
    );
    // scene = 0.5+0.3+0.2+0.2+0.1 = 1.3 → 封顶 1.0；function 0.6+0.2(定制中段? 0.1<0.3 不加)=0.6；component 0.4；config 0.3
    expect(strategy.recommendedApproach).toBe('scene-reuse');
    expect(strategy.confidence).toBe(1);
    expect(strategy.suggestedPackages).toEqual([
      '@yyc3/emotion-sound-education',
      '@yyc3/learning-analytics',
    ]);
    expect(strategy.customizationLevel).toBe('minimal');
  });

  it('功能复用画像：中定制+中等规模+多交互 → function-reuse 与通用包面', () => {
    const strategy = YYC3ReusabilityAnalyzer.analyzeRequirements(
      req({ customization: 0.5, scale: 'medium', interactions: ['text', 'voice', 'visual'] })
    );
    // function = 0.6+0.2+0.1+0.1 = 1.0；scene = 0.5+0.1(timeline<60)+0.1(education)-0? 定制 0.5 不减 → 0.7
    expect(strategy.recommendedApproach).toBe('function-reuse');
    expect(strategy.suggestedPackages).toEqual([
      '@yyc3/emotion-detection',
      '@yyc3/audio-synthesis',
      '@yyc3/emotion-analytics',
    ]);
    expect(strategy.customizationLevel).toBe('medium');
  });

  it('双高分画像 → hybrid（差距<0.15）；research+超高定制 → config 侧抬分', () => {
    const strategy = YYC3ReusabilityAnalyzer.analyzeRequirements(
      req({
        domain: 'research',
        timeline: 100,
        customization: 0.95,
        budget: 'high',
        compliance: ['gdpr', 'hipaa', 'sox'],
        scale: 'enterprise',
      })
    );
    // component = 0.4+0.4+0.2+0.1 = 1.0；config = 0.3+0.5+0.2+0.1 = 1.0 → 差距 0 → hybrid
    expect(strategy.recommendedApproach).toBe('hybrid');
    expect(strategy.suggestedPackages).toEqual([
      '@yyc3/emotion-sound-platform',
      '@yyc3/advanced-customization',
    ]);
    expect(strategy.customizationLevel).toBe('extensive');
  });

  it('effort 乘数链：enterprise×1.5 · 多合规×1.2 · 多语言×1.1；risk 分档', () => {
    const strategy = YYC3ReusabilityAnalyzer.analyzeRequirements(
      req({
        approachPlaceholder: true,
        scale: 'enterprise',
        timeline: 10,
        customization: 0.9,
        compliance: ['gdpr', 'hipaa', 'sox'],
        languages: ['zh-CN', 'en', 'ar'],
        interactions: ['text', 'voice', 'visual', 'gesture', 'biometric'],
      } as Partial<ProjectRequirements>)
    );
    // hybrid 10-45 × 1.5×1.2×1.1 = 1.98 → 20-90 天
    expect(strategy.estimatedEffort).toBe('20-90 天');
    // risk: 定制>0.8(+2) + timeline<14(+2) + 合规>2(+1) + enterprise 不加分 = 5 → high
    expect(strategy.riskLevel).toBe('high');
  });

  it('ROI 精算：medium+function-reuse → 省90天/¥72000/维护¥21600/ROI 60%', () => {
    const strategy = YYC3ReusabilityAnalyzer.analyzeRequirements(
      req({ scale: 'medium', timeline: 100, customization: 0.5 })
    );
    expect(strategy.roi.developmentTimeSaved).toBe(90);
    expect(strategy.roi.developmentCostSaved).toBe(72000);
    expect(strategy.roi.maintenanceCostReduction).toBe(21600);
    expect(strategy.roi.qualityImprovement).toBe(9.8);
    expect(strategy.roi.timeToMarketAdvantage).toBeCloseTo(10.3, 0);
    expect(strategy.roi.overallROI).toBe(60);
  });

  it('中等风险带：定制 0.7+timeline 20+双合规 → medium', () => {
    const strategy = YYC3ReusabilityAnalyzer.analyzeRequirements(
      req({ customization: 0.7, timeline: 20, compliance: ['gdpr', 'hipaa'] })
    );
    // 定制>0.6(+1)+timeline<30(+1)+合规不>2(0) = 2 → medium
    expect(strategy.riskLevel).toBe('medium');
  });
});

// ---------- YYC3ConfigGenerator ----------

describe('w29 emotion-reuse-toolkit YYC3ConfigGenerator', () => {
  const baseStrategy = YYC3ReusabilityAnalyzer.analyzeRequirements(req());

  it('平台/检测配置：域命名+交互过滤+healthcare 敏感度 0.9+education 0.7', () => {
    const cfg = YYC3ConfigGenerator.generateConfig(req({ domain: 'healthcare', interactions: ['text', 'voice', 'visual', 'gesture'] }), baseStrategy);
    expect(cfg.platform).toEqual({
      name: 'healthcare-emotion-platform',
      description: 'YYC³情感声效交互平台 - healthcare领域定制版本',
      domain: 'healthcare',
    });
    expect(cfg.features.emotionDetection.modes).toEqual(['text', 'voice', 'visual']);
    expect(cfg.features.emotionDetection.sensitivity).toBe(0.9);
    expect(cfg.features.emotionDetection.cultural).toBe('zh-CN');
    expect(cfg.features.emotionDetection.sampleRate).toBe(44100);

    const eduCfg = YYC3ConfigGenerator.generateConfig(req(), baseStrategy);
    expect(eduCfg.features.emotionDetection.sensitivity).toBe(0.7);
  });

  it('规模分档：enterprise 缓冲 2048/并发 10/空间音频/音质 ultra；prototype 降级面', () => {
    const ent = YYC3ConfigGenerator.generateConfig(req({ scale: 'enterprise' }), baseStrategy);
    expect(ent.features.soundSynthesis.quality).toBe('ultra');
    expect(ent.features.soundSynthesis.spatialAudio).toBe(true);
    expect(ent.features.soundSynthesis.maxConcurrentSounds).toBe(10);
    expect(ent.features.emotionDetection.bufferSize).toBe(2048);
    expect(ent.features.emotionDetection.realtime).toBe(true);
    expect(ent.deployment.environment).toBe('production');
    expect(ent.deployment.debugMode).toBe(false);
    expect(ent.deployment.performanceOptimization).toBe(true);

    const proto = YYC3ConfigGenerator.generateConfig(req({ scale: 'prototype' }), baseStrategy);
    expect(proto.features.soundSynthesis.quality).toBe('low');
    expect(proto.features.emotionDetection.realtime).toBe(false);
    expect(proto.features.analytics.enabled).toBe(false);
    expect(proto.deployment.environment).toBe('development');
    expect(proto.deployment.debugMode).toBe(true);
    expect(proto.deployment.apiUrl).toBe('https://api.yyc3.dev');
    expect(proto.deployment.ssl).toBe(true);
  });

  it('域/合规分档：风格映射/gdpr→accessible+隐私/hipaa→7y/sox→审计', () => {
    const styleCfg = YYC3ConfigGenerator.generateConfig(
      req({ domain: 'entertainment', compliance: ['gdpr', 'hipaa', 'sox'], userGroup: 'elderly' }),
      baseStrategy
    );
    expect(styleCfg.features.visualization.style).toBe('artistic');
    expect(styleCfg.features.visualization.colors).toBe('accessible');
    expect(styleCfg.features.visualization.animations).toBe(false);
    expect(styleCfg.features.analytics.privacyMode).toBe(true);
    expect(styleCfg.features.analytics.dataRetention).toBe('7y');
    expect(styleCfg.features.analytics.provider).toBe('internal');
    expect(styleCfg.features.analytics.trackingLevel).toBe('detailed');
    expect(styleCfg.security.dataEncryption).toBe(true);
    expect(styleCfg.security.anonymization).toBe(true);
    expect(styleCfg.security.auditLogging).toBe(true);

    const research = YYC3ConfigGenerator.generateConfig(req({ domain: 'research', compliance: [] }), baseStrategy);
    expect(research.features.analytics.trackingLevel).toBe('comprehensive');
    expect(research.features.analytics.provider).toBe('google-analytics');
    expect(research.features.analytics.privacyMode).toBe(false);
    expect(research.features.analytics.dataRetention).toBe('2y');
    expect(research.features.soundSynthesis.dynamicRange).toBe(48);
    expect(research.security.dataEncryption).toBe(false);
    expect(research.security.auditLogging).toBe(false);
  });

  it('集成/本地化：local 部署→本地存储+无 ssl；voice→azure ai；多语言→文化适配；ar→rtl', () => {
    const cfg = YYC3ConfigGenerator.generateConfig(
      req({ deployment: 'local', languages: ['en', 'ar'] }),
      baseStrategy
    );
    expect(cfg.integrations.storage).toEqual({ provider: 'local', encryption: false });
    expect(cfg.integrations.ai).toEqual({ provider: 'azure', model: 'gpt-4-turbo' });
    expect(cfg.deployment.apiUrl).toBe('http://localhost:3000');
    expect(cfg.deployment.ssl).toBe(false);
    expect(cfg.localization.rtlSupport).toBe(true);
    expect(cfg.localization.culturalAdaptation).toBe(true);
    expect(cfg.localization.supportedLocales).toEqual(['en', 'ar']);

    const noVoice = YYC3ConfigGenerator.generateConfig(req({ interactions: ['text'] }), baseStrategy);
    expect(noVoice.integrations.ai).toBeUndefined();
    expect(noVoice.localization.rtlSupport).toBe(false);
    expect(noVoice.localization.culturalAdaptation).toBe(false);
  });

  it('extensive 定制 → customPresets 指向自定义文件', () => {
    const strategy = YYC3ReusabilityAnalyzer.analyzeRequirements(req({ customization: 0.95 }));
    const cfg = YYC3ConfigGenerator.generateConfig(req({ customization: 0.95 }), strategy);
    expect(cfg.features.soundSynthesis.customPresets).toBe('./presets/custom.json');
    expect(cfg.features.soundSynthesis.audioFormat).toBe('webm');
  });
});

// ---------- YYC3CodeGenerator ----------

describe('w29 emotion-reuse-toolkit YYC3CodeGenerator', () => {
  const requirements = req({ domain: 'education', deployment: 'cloud', interactions: ['text', 'voice'] });
  const strategy = YYC3ReusabilityAnalyzer.analyzeRequirements(requirements);
  const config = YYC3ConfigGenerator.generateConfig(requirements, strategy);

  it('脚手架七件套：config/env/package/main/App/README 全落+function-reuse 增服务层', () => {
    const files = YYC3CodeGenerator.generateProjectScaffold(requirements, strategy, config);
    expect(Object.keys(files)).toEqual(
      expect.arrayContaining([
        'yyc3-emotion.config.json',
        '.env.local',
        'package.json',
        'src/main.tsx',
        'src/App.tsx',
        'src/services/EmotionService.ts',
        'README.md',
      ])
    );
    // function-reuse + medium 定制 → 非 minimal 即生成自定义 hook（路径固定 useCustomEmotion.ts，内容含域前缀）
    expect(files['src/hooks/useCustomEmotion.ts']).toContain('useCustomEducationEmotion');
    expect(files['yyc3-emotion.config.json']).toContain('"education-emotion-platform"');
    expect(files['.env.local']).toContain('YYC3_API_BASE_URL=https://api.yyc3.dev');
    expect(files['.env.local']).toContain('YYC3_AUDIO_QUALITY=high');
    const pkg = JSON.parse(files['package.json']);
    expect(pkg.name).toBe('education-emotion-platform');
    expect(pkg.dependencies['react']).toBe('latest');
    expect(pkg.dependencies['@azure/cognitiveservices-speech-sdk']).toBe('latest'); // voice 交互
    expect(pkg.dependencies['@azure/storage-blob']).toBe('latest'); // cloud 部署
    expect(Object.keys(pkg.dependencies)).toEqual(
      expect.arrayContaining(strategy.suggestedPackages)
    );
    expect(files['src/main.tsx']).toContain('YYC3EmotionSoundProvider');
    expect(files['src/main.tsx']).toContain(strategy.suggestedPackages[0]);
    expect(files['src/App.tsx']).toContain('<YYC3EmotionDetector />');
    expect(files['src/App.tsx']).toContain('<StudentDashboard />');
    expect(files['src/services/EmotionService.ts']).toContain('EducationEmotionService');
    expect(files['README.md']).toContain('# Education 情感交互平台');
    expect(files['README.md']).toContain(`**复用策略**: ${strategy.recommendedApproach}`);
  });

  it('scene-reuse + minimal 定制：domain 平台 Provider 主件+无服务层+无 hook；low 定制补 hook', () => {
    const sceneReq = req({ timeline: 20, customization: 0.1, budget: 'low' });
    const sceneStrategy = YYC3ReusabilityAnalyzer.analyzeRequirements(sceneReq);
    expect(sceneStrategy.recommendedApproach).toBe('scene-reuse');
    const sceneConfig = YYC3ConfigGenerator.generateConfig(sceneReq, sceneStrategy);
    const files = YYC3CodeGenerator.generateProjectScaffold(sceneReq, sceneStrategy, sceneConfig);
    expect(files['src/main.tsx']).toContain('YYC3EmotionEducationPlatform');
    expect(files['src/services/EmotionService.ts']).toBeUndefined();
    // minimal 定制 → 无自定义 hook
    expect(files['src/hooks/useCustomEmotion.ts']).toBeUndefined();
    // education 域骨架注入恒在（与复用策略无关）
    expect(files['src/App.tsx']).toContain('<StudentDashboard />');

    // customization 0.3 → low（非 minimal）→ hook 生成
    const lowReq = req({ timeline: 20, customization: 0.3, budget: 'low' });
    const lowStrategy = YYC3ReusabilityAnalyzer.analyzeRequirements(lowReq);
    const lowFiles = YYC3CodeGenerator.generateProjectScaffold(
      lowReq,
      lowStrategy,
      YYC3ConfigGenerator.generateConfig(lowReq, lowStrategy)
    );
    expect(lowFiles['src/hooks/useCustomEmotion.ts']).toContain('useCustomEducationEmotion');
  });

  it('healthcare 域 App 骨架注入 PatientMonitor 区块', () => {
    const hcReq = req({ domain: 'healthcare', interactions: ['text'] });
    const hcStrategy = YYC3ReusabilityAnalyzer.analyzeRequirements(hcReq);
    const hcConfig = YYC3ConfigGenerator.generateConfig(hcReq, hcStrategy);
    const files = YYC3CodeGenerator.generateProjectScaffold(hcReq, hcStrategy, hcConfig);
    expect(files['src/App.tsx']).toContain('<PatientMonitor />');
    expect(files['src/App.tsx']).toContain('Healthcare 情感交互平台');
  });
});

// ---------- CLI 入口 ----------

describe('w29 emotion-reuse-toolkit createYYC3EmotionApp CLI', () => {
  it('interactive 模式未实现 → 抛错（TODO 桩行为锁）', async () => {
    silence();
    await expect(createYYC3EmotionApp('demo', { interactive: true })).rejects.toThrow(
      'Interactive mode not yet implemented'
    );
  });

  it('非交互模式全链跑通（domain/scale 选项透传默认需求；writeProjectFiles TODO 桩静默）', async () => {
    await expect(createYYC3EmotionApp('demo-app', { domain: 'business', scale: 'small' })).resolves.toBeUndefined();
  });
});

// ---------- YYC3YuNLPAnalyzer ----------

describe('w29 NLPAnalyzer YYC3YuNLPAnalyzer', () => {
  it('工厂默认配置合并：createNLPAnalyzer 无参/覆盖参', () => {
    const analyzer = createNLPAnalyzer();
    expect(analyzer).toBeInstanceOf(YYC3YuNLPAnalyzer);
    const custom = createNLPAnalyzer({ languages: ['en'], timeout: 5000 });
    expect((custom as unknown as { config: { languages: string[]; timeout: number } }).config).toMatchObject({
      languages: ['en'],
      timeout: 5000,
      confidenceThreshold: 0.7,
    });
  });

  it('未初始化生命周期缺环行为锁：构造器不调用 initialize → 语种表空 → 语言守卫抛错且 catch 重包 ANALYSIS_FAILED', async () => {
    silence();
    const analyzer = createNLPAnalyzer({ languages: ['en', 'zh'] });
    const result = await analyzer.processInput(yuInput('hello world'));
    expect(result.success).toBe(false);
    // UNSUPPORTED_LANGUAGE 原生错误被 catch 捕获后统一重包为 ANALYSIS_FAILED；
    // createError 产的是纯对象非 Error 实例 → instanceof 失败 → 兜底文案
    expect(result.errors?.[0].code).toBe(YYC3YuErrorCode.ANALYSIS_FAILED);
    expect(result.errors?.[0].message).toBe('Unknown analysis error');
    // 缺省输出骨架仍完整（neutral 情感/UNKNOWN 意图/置信度兜底 0.5）
    expect(result.sentiment.overall.label).toBe('neutral');
    expect(result.intent.primary.intent).toBe('UNKNOWN');
    expect(result.confidence.sentiment).toBe(0.5);
  });

  it('初始化后全链：实体提取（数字+英文人名）+情感分析+成功输出', async () => {
    silence();
    const analyzer = createNLPAnalyzer({ languages: ['en', 'zh'] });
    (analyzer as unknown as { initialize: () => void }).initialize();
    const result = await analyzer.processInput(
      yuInput('John Smith scored 99.5 points. Good excellent work!', { context: { language: 'en' } as never })
    );
    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
    const numbers = result.entities.filter((e) => e.type === 'number');
    expect(numbers.map((n) => n.text)).toEqual(expect.arrayContaining(['99.5']));
    const persons = result.entities.filter((e) => e.type === 'person');
    expect(persons.map((p) => p.text)).toContain('John Smith');
    expect(result.sentiment.overall.label).toBe('positive');
    expect(result.confidence.overall).toBeGreaterThan(0.5);
    expect(result.processingTime).toBeGreaterThanOrEqual(0);
  });

  it('analyze 与 processInput 同路；analyzeSentiment 中文词典正负判别', async () => {
    silence();
    const analyzer = createNLPAnalyzer({ languages: ['zh'] });
    (analyzer as unknown as { initialize: () => void }).initialize();
    await expect(analyzer.analyze(yuInput('这个产品很优秀 很棒', { context: { language: 'zh' } as never }))).resolves.toMatchObject({
      success: true,
    });
    const zhPos = await analyzer.analyzeSentiment('优秀 精彩 令人惊叹', { language: 'zh' } as never);
    expect(zhPos.overall.label).toBe('positive');
    const zhNeg = await analyzer.analyzeSentiment('糟糕 可怕 差', { language: 'zh' } as never);
    expect(zhNeg.overall.label).toBe('negative');
    expect(zhNeg.overall.score).toBeLessThan(0);
  });

  it('validateInput 四臂：空内容/非字符串/超长/未启用分析类型（initialize 后启用表生效）', () => {
    silence();
    const analyzer = createNLPAnalyzer({ languages: ['en'], enabledAnalysis: [YYC3AnalysisType.SENTIMENT] });
    (analyzer as unknown as { initialize: () => void }).initialize();
    const empty = analyzer.validateInput(yuInput(''));
    expect(empty.valid).toBe(false);
    expect(empty.errors[0].message).toBe('Input content cannot be empty');

    const nonString = analyzer.validateInput(yuInput(42));
    expect(nonString.errors[0].message).toBe('Content must be a string');

    const tooLong = analyzer.validateInput(yuInput('a'.repeat(100001)));
    expect(tooLong.errors[0].message).toContain('Input exceeds maximum length');

    const unsupportedType = analyzer.validateInput(
      yuInput('hello', { analysisType: [YYC3AnalysisType.INTENT, YYC3AnalysisType.RELATION] })
    );
    expect(unsupportedType.errors[0].message).toContain('Unsupported analysis types');

    const ok = analyzer.validateInput(yuInput('hello', { analysisType: [YYC3AnalysisType.SENTIMENT] }));
    expect(ok.valid).toBe(true);
  });

  it('未初始化态 validateInput：启用表空 → 请求任何分析类型均判不支持（缺环二次锁）', () => {
    silence();
    const analyzer = createNLPAnalyzer({ languages: ['en'] });
    const result = analyzer.validateInput(yuInput('hello', { analysisType: [YYC3AnalysisType.SENTIMENT] }));
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain('Unsupported analysis types');
  });

  it('processInput 验证失败短路：空内容直接失败输出', async () => {
    silence();
    const analyzer = createNLPAnalyzer({ languages: ['en'] });
    const result = await analyzer.processInput(yuInput(''));
    expect(result.success).toBe(false);
    expect(result.errors?.[0].code).toBe(YYC3YuErrorCode.ANALYSIS_FAILED);
    expect(result.entities).toEqual([]);
  });

  it('processInput 非字符串内容被 validate 前置拦截（内部字符串守卫为防御死臂——validate 恒先拦截非空非字符串）', async () => {
    silence();
    const analyzer = createNLPAnalyzer({ languages: ['en'] });
    (analyzer as unknown as { initialize: () => void }).initialize();
    const result = await analyzer.processInput(yuInput({ raw: 'object' }));
    expect(result.success).toBe(false);
    expect(result.errors?.[0].message).toBe('Content must be a string');
  });

  it('extractEntities 双语面：en 人名/zh 恒空（简化模式登记）；数字通用', async () => {
    silence();
    const analyzer = createNLPAnalyzer({ languages: ['en', 'zh'] });
    (analyzer as unknown as { initialize: () => void }).initialize();
    const en = await analyzer.extractEntities('Alice Johnson met 3 people');
    expect(en.filter((e) => e.type === 'person').map((e) => e.text)).toContain('Alice Johnson');
    expect(en.some((e) => e.text === '3')).toBe(true);
    const zh = await analyzer.extractEntities('张三 李四 5 个', { language: 'zh' } as never);
    expect(zh.filter((e) => e.type === 'number').map((e) => e.text)).toEqual(['5']);
    expect(zh.filter((e) => e.type === 'person')).toEqual([]);
  });

  it('recognizeIntent 四分支：QUESTION/HELP/GRATITUDE/INFORMATIONAL', async () => {
    silence();
    const analyzer = createNLPAnalyzer();
    expect((await analyzer.recognizeIntent('What should I do?')).primary.intent).toBe('QUESTION');
    expect((await analyzer.recognizeIntent('How does this work')).primary.score).toBe(0.8);
    expect((await analyzer.recognizeIntent('I need help with support')).primary.intent).toBe('HELP');
    expect((await analyzer.recognizeIntent('Thank you so much')).primary.intent).toBe('GRATITUDE');
    expect((await analyzer.recognizeIntent('The system runs fine')).primary.intent).toBe('INFORMATIONAL');
    expect((await analyzer.recognizeIntent('plain text')).confidence).toBe(0.5);
  });

  it('情感中性兜底与最低置信度：无情感词 → neutral/score 0/confidence 0.3', async () => {
    silence();
    const analyzer = createNLPAnalyzer({ languages: ['en'] });
    const neutral = await analyzer.analyzeSentiment('ordinary content only');
    expect(neutral.overall.label).toBe('neutral');
    expect(neutral.overall.score).toBe(0);
    expect(neutral.confidence).toBe(0.3);
    expect(neutral.aspects).toEqual([]);
    expect(neutral.emotions).toEqual([]);
  });

  it('calculateOverallConfidence 权重合成（3:2:3:1:1）', () => {
    silence();
    const analyzer = createNLPAnalyzer();
    const scores = { entity: 1, sentiment: 0.5, intent: 1, concept: 0, relation: 0 };
    // 1*0.3 + 0.5*0.2 + 1*0.3 + 0 + 0 = 0.7
    const total = (
      analyzer as unknown as { calculateOverallConfidence: (s: typeof scores) => number }
    ).calculateOverallConfidence(scores);
    expect(total).toBeCloseTo(0.7, 5);
  });
});
