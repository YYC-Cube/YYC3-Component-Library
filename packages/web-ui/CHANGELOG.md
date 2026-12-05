# @yyc3/web-ui

## 1.2.0

### Minor Changes

- **@yyc3/web-ui 首发 npm 公开发布**（六业务包第二单，六域批次①）。

  - 首发版本 1.1.1 → **1.2.0**：npm registry 此前 E404（2026-12-05 实测 `npm view @yyc3/web-ui` 未命中），全部版本号空位；包内容自 Phase 5a/5b（1.1.0）+ dep 联动（1.1.1）后代码面零变更，本版语义增量 = 公开可用性 + 发布门实证 + 元数据补齐。
  - **发布门四关实跑全绿（2026-12-05 实测）**：① tsc --noEmit 0 错 ② tsup build CJS 24.15KB / ESM 21.40KB / DTS 3.93KB exit 0 ③ vitest 2 文件 38 用例全绿 ④ istanbul 全口径 **98.68S / 96.71B / 98F / 100L** 四项全 >85（85 阈值门 exit 0；与 PR#65 批次 1 铁律门记录 96.71B/100L 一致）。
  - 包面：YYC3Provider（HubLike 注入解耦版）+ useYYC3/useChat/useAgents/useSkills/useAI 五 hooks + ChatInterface/AgentSelector/SkillPanel/GlitchText/NeonCard 五组件，10 出口全量桶导出；依赖 @yyc3/lib ^0.5.0（caret 已满足，无范围改写）。
  - 元数据补齐（fleet 标准，medical 先例）：package.json 补 repository（directory packages/web-ui）。
  - 流水线批次定位：0=@yyc3/lib 硬阻塞已解 → 1 速赢（web-ui 本单/education 待达门）→ 2 中型（admin/medical/my-mgmt；medical 1.1.0 已首发）。

## 1.1.1

### Patch Changes

- Updated dependencies [fea559a]
- Updated dependencies [062f965]
- Updated dependencies [b2228ec]
  - @yyc3/lib@0.5.0

## 1.1.0

### Minor Changes

- f9016fe: Phase 5a：@yyc3/web-ui 新包首发（第 16 包）——S3 迁入 personal 副本 web-ui（9 件/620 行）：YYC3Provider（**D2 解耦版**：HubLike 接口注入替代 @yyc3/core 单点依赖，支持纯 UI 模式与既有 hub 实例接入）/ useYYC3/useChat/useAgents（AI 家族八成员档案）/useSkills 四 hooks + ChatInterface/AgentSelector/SkillPanel/GlitchText 四组件。修复：JSX 命名空间×4（React 19 types）、createPortal 型全局引用、timerRef 初始化。7 用例全绿（Provider 三态/chat 双消息/八成员/技能/glitch）。**D2 裁决：core（2,704 行）暂不迁入**——仅 provider 单点消费，解耦成本最低；core 全量迁入推迟至多包真实需求。5b 待入：NeonCard（178）+ useAI（226）。
- 755d1a2: Phase 5b（web-ui 全量闭环）：NeonCard（178 行：双主题色映射/IntersectionObserver 入场显现（含 jsdom 守卫适配）/shimmer/键盘可达）+ useAI（226 行：七提供商/OpenAI 兼容 SSE 流式/30s 超时/localStorage 配置版本迁移/离线 fallback 模拟流）迁入。桶导出全量（10 组件 hooks）。技术债登记：NeonCard 无 rest 透传（data-* 不达 DOM，源样保留待上游修）。测试 7→**10 全绿**。**web-ui 15 文件全量闭环 ✅**

### Patch Changes

- Updated dependencies [997d58e]
- Updated dependencies [ecc3e4e]
  - @yyc3/lib@0.2.0
