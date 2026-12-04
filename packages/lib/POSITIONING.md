---
file: POSITIONING.md
title: "@yyc3/lib 包定位定义"
description: 共享功能库定位——零依赖工具/Hooks/i18n/错误处理/通用服务
author: YYC³ Team <admin@0379.email>
version: v1.1.0
created: 2026-11-04
updated: 2026-12-05
status: published
tags: [positioning, package, lib]
category: positioning
language: zh-CN
audience: developers
complexity: basic
---

# @yyc3/lib 包定位定义

| 要素 | 定义 |
| --- | --- |
| **一句话定位** | 全库共享功能层——零依赖工具函数（date/string/validation/data）+ 通用 Hooks（8）+ i18n 翻译器 + 错误处理系统 + 通用服务层（services：AI 交互/语音/NLP + 管理后台通用域服务：支付/通知/数据分析） |
| **包层级** | 共享库层（被全部包消费） |
| **边界** | ✅ 纯逻辑、通用 Hooks、零 SDK 通用服务骨架（网关/后端一律配置或适配器注入）；❌ UI 渲染（归 ui）、Agent 平台能力（归 web-ui）、真实网关对接与本进程持久化（消费方注入）、业务种子数据（不入库） |
| **主要消费方** | @yyc3/ui（cn 消费）+ 全部域包潜在消费 |
| **来源** | UI-8 yyc3-reusable-components 五源包全量（utils/hooks/types/i18n/error-handling，D0）+ lib services 真身批次（YYC-cloud-platform，2026-11-06）+ S3 管理域滚动批（KB-UI Clube，2026-12-05） |
| **去留状态** | ✅ 保留（核心包，v0.4.x） |
| **后续方向** | 源 24 功能包按需评估；管理域滚动批续批（validations 校验层等）逐案评估 |

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v1.1.0 | 2026-12-05 | 定位修订：确认 services 通用服务层入定位面（2026-11-06 批次 8 件 + S3 滚动批 3 件 + mock-db）；边界补「零 SDK 骨架 + 注入制」条款 | YYC³ Team |
| v1.0.0 | 2026-11-04 | Phase 7 首批：包定位定义建档 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）· 言启象限 | 语枢未来<br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· admin@0379.email</sub>
</p>
