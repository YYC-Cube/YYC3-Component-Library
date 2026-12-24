// ============================================================
// YYC³ · @yyc3/ai 批次③ W21 · emotion-sound-platform 验证脚本族定性 + 全采
// （W20 输入清单：验证脚本族六件 0% ~134S——脚本 vs 组件定性甄别）
// 定性结论（任务第 4 项——import 语义甄别）：
//  · 六件全为顶层自执行验证脚本（非组件、无导出面）：import 即全量
//    执行，三件（quick-verify/simple-verify/check-all-fixes）以
//    process.exit 终结——「另档不可测」甄别被本批手法推翻：
//  · process.exit spy 拦截（vi.spyOn(process,'exit').mockImplementation）
//    → 脚本逻辑真跑到底、仅进程生命周期副作用被截——真跑实测非硬造，
//    六件全部可测化（134S 级全采落地）
//  · simple-verify/check-all-fixes 经 import.meta.url+fs 读同目录源文件
//    （emotion-sound-types.ts/components.tsx 均实存）——vitest jsdom
//    下 node fs 直通，脚本核验逻辑原样执行
//  · detailed-validation/complete-validation/emotion-sound-types/
//    components.tsx/index.tsx 不在本批清单（W22 输入：另行甄别）
// 手法（复用 + 登记）：
//  · vi.resetModules + 动态 import 每件独立跑（顶层副作用一模块一次）
//  · process.exit spy 每用例重装 + silenceConsole 压脚本自带日志
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type fs from 'fs';
import { silenceConsole } from '../../../../../ui/src/__tests__/helpers';

const spyExit = () =>
  vi.spyOn(process, 'exit').mockImplementation((() => undefined as never) as typeof process.exit);

describe('emotion-sound-platform 验证脚本族（六件定性全采）', () => {
  let exitMock: ReturnType<typeof spyExit>;

  beforeEach(() => {
    silenceConsole();
    vi.resetModules();
    exitMock = spyExit();
  });

  afterEach(() => {
    exitMock.mockRestore();
  });

  it('final-verify：顶层 runAllVerifications 全链（预设校验/类型定义/中文字符三验）', async () => {
    await import('../final-verify');
    /* 顶层自执行——import 即全链跑毕；无 process.exit 终结件 */
    expect(exitMock).not.toHaveBeenCalled();
  });

  it('quick-verify：类型导入 + 对象创建双验（process.exit 拦截后真跑到底）', async () => {
    await import('../quick-verify');
    /* 脚本终结符：全过 exit(0)——修复核验逻辑真跑，退出码被截 */
    expect(exitMock).toHaveBeenCalledTimes(1);
    expect(exitMock).toHaveBeenCalledWith(0);
  });

  it('simple-verify：fs 读源核验三关键修复位（import.meta.url 同目录语义）', async () => {
    await import('../simple-verify');
    /* 真 verdict 锁定（甄别登记，非 bug）：脚本 pattern 检查「可选形」
     * position?:/enabled?:——当前源已演进为必填形（enabled: boolean /
     * position: {x,y,z}），脚本退出 1 = 其对当前源的真判定；filterSweep
     * 7/7 curve 检查过。历史修验脚本 pattern 漂移归档决策留 W22 */
    expect(exitMock).toHaveBeenCalledTimes(1);
    expect(exitMock).toHaveBeenCalledWith(1);
  });

  it('check-all-fixes：全修复核验 + results 汇总双臂（errors 非空分流真跑）', async () => {
    await import('../check-all-fixes');
    /* 真 verdict 锁定：adaptationRate=1/stereoPanning 可选/学习参数四属性
     * 三检过；hrtf?/roomAcoustics?/distanceAttenuation? 三可选属性已从
     * YYC3SpatialAudio 移除（源演进）→ errors 非空臂真实落入 */
    expect(exitMock).toHaveBeenCalledTimes(1);
    expect(exitMock).toHaveBeenCalledWith(1);
  });

  it('verify-fixes：纯顶层提示脚本（无 exit 终结）', async () => {
    await import('../verify-fixes');
    expect(exitMock).not.toHaveBeenCalled();
  });

  it('check-emotion-presets：预设配置逐项校验链（无 exit 终结）', async () => {
    await import('../check-emotion-presets');
    expect(exitMock).not.toHaveBeenCalled();
  });
});

/* ════════ 受控桩臂（fs 内容定性 + 类型模块毒化——失败/成功双分流）════════ */
describe('emotion-sound-platform 脚本族受控桩臂', () => {
  let exitMock: ReturnType<typeof spyExit>;

  beforeEach(() => {
    silenceConsole();
    vi.resetModules();
    exitMock = spyExit();
  });

  afterEach(() => {
    exitMock.mockRestore();
    vi.doUnmock('fs');
    vi.doUnmock('../emotion-sound-types');
  });

  /** fs.readFileSync 受控桩：按文件尾段路由内容（W18 fs 受控桩手法） */
  const doMockFs = (route: (tail: string) => string) => {
    vi.doMock('fs', async (importOriginal) => {
      const orig = await importOriginal<typeof import('fs')>();
      const real = orig.readFileSync.bind(orig);
      const stub = (p: fs.PathLike, ...rest: unknown[]) => {
        const tail = String(p).split('/').pop() ?? '';
        if (tail.endsWith('.ts') || tail.endsWith('.tsx')) return route(tail);
        return real(p, ...(rest as []));
      };
      return { ...orig, default: { ...orig, readFileSync: stub }, readFileSync: stub };
    });
  };

  it('simple-verify 好内容臂：可选形 pattern 命中 → exit(0) 成功分流（S46-47）', async () => {
    doMockFs((tail) =>
      tail === 'emotion-sound-types.ts'
        ? 'export interface X { position?: { x: number }; enabled?: boolean }'
        : 'filterSweep: { curve: "linear" }',
    );
    await import('../simple-verify');
    expect(exitMock).toHaveBeenCalledWith(0);
  });

  it('check-all-fixes 全好内容臂：五检全过 → errors 空 + exit(0)（S57/96 成功分流）', async () => {
    doMockFs((tail) =>
      tail === 'emotion-sound-types.ts'
        ? 'adaptationRate: 1; stereoPanning?: {}; hrtf?: {}; roomAcoustics?: {}; distanceAttenuation?: {}; userFeedbackWeight: 1; behaviorPatternWeight: 1; emotionAccuracyWeight: 1; forgettingFactor: 1'
        : 'filterSweep: { curve: "linear" }',
    );
    await import('../check-all-fixes');
    expect(exitMock).toHaveBeenCalledWith(0);
  });

  it('check-all-fixes 全坏内容臂：五检全败 → errors 五条 + exit(1)（S34-35/42-43/65-66/77-78）', async () => {
    doMockFs((tail) =>
      tail === 'emotion-sound-types.ts'
        ? 'adaptationRate: 1; adaptationRate: 2; userFeedbackWeight: 1'
        : 'filterSweep: { volume: 1 }',
    );
    await import('../check-all-fixes');
    expect(exitMock).toHaveBeenCalledWith(1);
  });

  it('check-all-fixes fs 抛错臂：readFileSync 异常 → catch 兜底 + exit(1)（S83-84）', async () => {
    vi.doMock('fs', async (importOriginal) => {
      const orig = await importOriginal<typeof import('fs')>();
      const thrower = () => {
        throw new Error('boom-fs');
      };
      return { ...orig, default: { ...orig, readFileSync: thrower }, readFileSync: thrower };
    });
    await import('../check-all-fixes');
    expect(exitMock).toHaveBeenCalledWith(1);
  });

  it('quick-verify 类型模块毒化臂：枚举访问抛错 → 双 catch + exit(1)（S13-14/88-89/110-111）', async () => {
    vi.doMock('../emotion-sound-types', () => ({}));
    await import('../quick-verify');
    expect(exitMock).toHaveBeenCalledTimes(1);
    expect(exitMock).toHaveBeenCalledWith(1);
  });

  it('final-verify 类型模块毒化臂：verifyTypeDefinitions 抛错 → catch + 汇总失败分流（S186-187/231）', async () => {
    vi.doMock('../emotion-sound-types', () => ({}));
    await import('../final-verify');
    /* 预设/中文字符两验仍过，类型验败 → 汇总「未全部通过」else 臂 */
    expect(exitMock).not.toHaveBeenCalled();
  });
});
