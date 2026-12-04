---
'@yyc3/lib': minor
---

S3 AI 域滚动批·通用基础件第一批（KB-UI YYC3-AI-Family-Matrix 源，89 舰队工作源）：新增 CRDT 原语（LWWRegister/GCounter/mergeState）、TTL+LRU CacheManager（含全局命名缓存）、Web Crypto AES-256-GCM crypto-vault（secureStorage 降级/回退制）、统一 BroadcastChannel 同步中枢（域路由 + 旧通道兼容）、跨标签页 cross-tab-sync；全部零外部 SDK（源 lib 135 件实测仅 1 件 supabase 耦合，本批五件零耦合）；真测试搬运 90 用例（源 lib 36/36 专项测试全绿谱系）+ 真双通道投递补臂，新件 istanbul 99.15S/94B/98.48F/99.57L；包级 97.2S/88.85B/97.27F/97.55L 三连升。
