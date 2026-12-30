import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import { defineConfig, type Plugin } from 'vitest/config';

import react from '@vitejs/plugin-react';

const dirname =
  typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));

// Phase 1 固化：还原源项目 `@/` 别名（按 importer 所属包解析）
// `@/src/x`（来自 packages/ai/…）→ packages/ai/src/x
// 批次 1（2026-11-27）：education（AIWidgetContext/PerformanceDashboard）以 `@/lib/…`
// 短式书写——主解析（原样拼接）不存在时回退 `src/` 前缀（additive，不改变既有解析）。
// 根锚定取多候选（importer 推导 / cwd / 配置 dirname）：config 在 vm 上下文二次求值时
// __dirname 可能为 '/'，单一锚定会合成不存在的绝对路径并被 externalize 成怪异报错。
function atAliasPerPackage(): Plugin {
  const packagesDir = path.join(dirname, 'packages');
  return {
    name: 'yyc3-at-alias-per-package',
    enforce: 'pre',
    resolveId(source, importer) {
      if (process.env.YYC3_ALIAS_DEBUG && source.startsWith('@'))
        console.log('[at-entry]', dirname, '|', source, '| imp:', String(importer).slice(-45));
      if (!source.startsWith('@/') || !importer) return null;
      const rel = source.slice(2);
      // 批次③W36（2026-12-30）修复：仓库迁居 components/packages/ 后 importer
      // 绝对路径先含 `/packages/YYC3-Component-Library/`（仓库自身目录名）再含
      // 真 `/packages/ai/` 段——原「首个 /packages/X/ 匹配」单包名抽取取到仓库名，
      // 全候选落空 → `@/x` 全量坠入 yyc3AiUnresolvedStub 虚拟桩（本地单跑
      // voiceUtils/gestureUtils undefined 族红、CI 干净检出路径无前缀段不受影响，
      // w34-ppt-b 等本地复现实证）。改为 matchAll 全匹配 × 存在性校验候选：
      // 每个匹配包名分别按 packagesDir 直拼 / importer 前缀根 / cwd 三向装配
      // base，fs 存在者胜出——迁移鲁棒（任意含 /packages/ 前缀的仓址均自愈），
      // 旧路径语义不变（首个真包候选命中序与原单匹配一致）。
      // 注意尾斜杠须用 (?=\/) 前瞻不消费——否则首个匹配吞掉共享 '/'，
      // 紧随的真包段 /packages/ai/ 永不再匹配（实证仅得仓库名单匹配）。
      const pkgNames = [...importer.matchAll(/\/packages\/([^/]+)(?=\/)/g)].map((m) => m[1]);
      if (pkgNames.length === 0) return null;
      const bases = new Set<string>();
      for (const name of pkgNames) {
        bases.add(path.join(packagesDir, name));
        const pkgIdx = importer.indexOf(`/packages/${name}/`);
        if (pkgIdx > 0) bases.add(path.join(importer.slice(0, pkgIdx), 'packages', name));
        bases.add(path.join(process.cwd(), 'packages', name));
      }
      for (const base of bases) {
        for (const relCand of [rel, path.join('src', rel)]) {
          const direct = path.join(base, relCand);
          for (const ext of ['.ts', '.tsx', '.mts', '.cts']) {
            if (fs.existsSync(direct + ext)) return direct + ext;
          }
          if (fs.existsSync(direct)) return direct;
          const index = path.join(direct, 'index');
          for (const ext of ['.ts', '.tsx']) {
            if (fs.existsSync(index + ext)) return index + ext;
          }
        }
      }
      return null;
    },
  };
}

// Vitest 5 兼容（2026-11-04）：本文件仅含 unit 工程；
// storybook 浏览器工程拆至 vitest.storybook.config.ts（`pnpm test:storybook`），
// 避免 storybookTest 插件在默认测试启动时扫描 stories/**/*.mdx 失败而拖垮全部工程
// 8 债清零批（2026-11-07）CI 根因修复：vite 对 workspace 包 bare import 走
// package.json exports → ./dist/index.mjs；CI test job 不跑 build 无 dist → 解析断
// （本地因持续 build 有 dist 而长期被遮蔽）。此插件把 @yyc3/* 重定向到源码桶，
// 测试语义 = 测 workspace 包源码，与 dist 存在与否解耦。
function yyc3WorkspaceAlias(): Plugin {
  const pkgRoot = path.join(dirname, 'packages');
  const names = fs.readdirSync(pkgRoot).filter((n) => fs.existsSync(path.join(pkgRoot, n, 'package.json')));
  return {
    name: 'yyc3-workspace-alias',
    enforce: 'pre',
    resolveId(source) {
      if (!source.startsWith('@yyc3/')) return null;
      const [pkg, ...rest] = source.slice(6).split('/');
      if (!names.includes(pkg)) return null;
      const base = path.join(pkgRoot, pkg, 'src');
      if (rest.length === 0) {
        for (const entry of ['index.ts', 'index.tsx']) {
          const p = path.join(base, entry);
          if (fs.existsSync(p)) return p;
        }
        return null;
      }
      const rel = rest.join('/');
      for (const cand of [`${rel}.tsx`, `${rel}.ts`, `${rel}/index.tsx`, `${rel}/index.ts`]) {
        const p = path.join(base, cand);
        if (fs.existsSync(p)) return p;
      }
      return null;
    },
  };
}

// 覆盖率测量兜底（批次② · 2026-12-05）：packages/ai 为整应用误迁（见
// packages/ai/src/index.ts 技术债登记），src 内存在 175 个解析不到的 `@/*` 缺件
// 与若干未声明依赖的 bare import。无覆盖跑测试不触碰这些文件所以从未暴露；
// istanbul --coverage.include 会对全部未覆盖文件做 transform，第一个解析失败
// 即崩全量（figma:asset、@/lib/auth 依次为已实证的两层）。
// 本插件只在 vite 全解析管线（this.resolve skipSelf）失败后，把断链 specifier
// 承接到虚拟桩模块——精准、不遮蔽任何可解析模块；被执行路径真用到断链符号
// 仍会显式失败，不静默造假覆盖。作用域仅限 packages/ai/src 的 importer。
function yyc3AiUnresolvedStub(): Plugin {
  const aiSrc = path.join(dirname, 'packages', 'ai', 'src');
  const STUB_ID = '\0yyc3-ai-unresolved-stub';
  const STUB_CODE = [
    '// 虚拟桩：仅承接 packages/ai 断链 import（覆盖率测量兜底，非业务代码）',
    'const stub = new Proxy(function stub() {}, {',
    '  get(_t, prop) {',
    '    if (prop === "__esModule") return true;',
    '    if (prop === "default" || prop === "stub") return stub;',
    '    return stub;',
    '  },',
    '  apply() { return stub; },',
    '});',
    'export default stub;',
    'export const __yyc3UnresolvedStub = true;',
    '',
  ].join('\n');
  return {
    name: 'yyc3-ai-unresolved-stub',
    enforce: 'post',
    async resolveId(source, importer) {
      if (!importer) return null;
      if (!importer.split('?')[0].startsWith(aiSrc)) return null;
      if (source.startsWith('\0') || source.startsWith('virtual:')) return null;
      try {
        const resolved = await this.resolve(source, importer, { skipSelf: true });
        if (resolved) return null;
      } catch {
        // 解析器抛错 = 断链，承接进桩
      }
      return STUB_ID;
    },
    load(id) {
      if (id !== STUB_ID && !id.startsWith(STUB_ID + '?')) return null;
      return STUB_CODE;
    },
  };
}

export default defineConfig({
  plugins: [react(), atAliasPerPackage(), yyc3WorkspaceAlias(), yyc3AiUnresolvedStub()],
  resolve: {
    // 依赖升级（2026-11-04 dependabot）后出现双 React 实例（useState of null），
    // 强制去重保证组件与 RTL 共享同一 React
    dedupe: ['react', 'react-dom'],
    alias: [
      // 批次 1：education 组件的 `@/` 短式导入（tsconfig paths）在 vite 8
      // 原生 tsconfig 解析中先于插件 hook 且解析失败——alias 优先级最高，显式收口。
      // `@/src/x`（ai 包写法）由 atAliasPerPackage 兜底，不与此处冲突。
      {
        find: /^@\/components\/ui\/(.*)$/,
        replacement: path.join(dirname, 'packages', 'ui', 'src', '$1'),
      },
      // admin 批次 1（2026-11-27）：admin 源码 `@/components/…` 自引用
      // （charts 四件 / logo / theme-provider / error-notification-system /
      // mobile/gesture-support）。必须排在 education 兜底别名之前，
      // 否则被吞进 education/src 导致 resolve 断（istanbul 未覆盖文件
      // transform 阶段直接炸全量 coverage）。
      {
        find: /^@\/components\/charts\/(.*)$/,
        replacement: path.join(dirname, 'packages', 'admin', 'src', 'charts', '$1'),
      },
      {
        find: /^@\/components\/(logo|theme-provider|error-notification-system|mobile\/gesture-support)$/,
        replacement: path.join(dirname, 'packages', 'admin', 'src', '$1'),
      },
      {
        // 批次③W2（2026-12-05）：`@/lib` `@/types` 从 education 兜底中排除——
        // ai 包 lib 层（apiKeyService/apiAuthMiddleware 等）以裸 `@/lib`/`@/types`
        // 自引用且为运行时值导入，落入 education 兜底后断链被虚拟桩吞掉
        // （singleton 恒 undefined → 认证链全瘫）。排除后交由
        // atAliasPerPackage 按 importer 所属包解析（ai→ai/src/lib，
        // education→education/src/lib，music→music/src/lib），各归其主。
        find: /^@\/(?!(?:src|lib|types)\/)(.*)$/,
        replacement: path.join(dirname, 'packages', 'education', 'src', '$1'),
      },
    ],
  },
  test: {
    environment: 'jsdom',
    include: ['packages/*/src/**/*.{test,spec}.{ts,tsx}'],
    setupFiles: ['./vitest.setup.ts'],
    // 批次③W25（2026-12-13）资源 ceiling 治理：vitest forks 池 isolate 模式
    // 每文件一 worker（124 文件 = 124 worker 生成），并发上限 = CPU 核数——
    // CI 4 vCPU 宿主 4 worker 并发 × 重图冒烟片各至堆顶 GC 抖动 = OOM→
    // SIGABRT/挂起谱系（W23-W24 七波实证）。'50%' 并发对折：CI 2 worker
    // （峰内存 ~-50%），本地 16 核 8 worker（峰 RSS 3.26GB→~2GB 实测），
    // 全量单跑时长 +~40% 仍在时限内。配合 W25 根因件：挂起真身 =
    // useSearchParams mock 厂每渲染新实例 × 页面 useEffect [searchParams]
    // 无限 setState 循环（见 packages/ai/src/__tests__/pages-w25-me-search）。
    maxWorkers: '50%',
  },
});
