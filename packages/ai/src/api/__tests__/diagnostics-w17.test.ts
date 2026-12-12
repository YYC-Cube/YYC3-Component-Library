// ============================================================
// YYC³ · @yyc3/ai 批次③ W17 · diagnostics 路由 fs 链深采
// （W16 输入清单「models/sync fs 链」同族——diagnostics GET 以
//  fs.promises.readFile 读三份诊断源文件（diagnostics.json /
//  lint-after-fix2.txt / tsc-errors.txt），readFileSafe catch 吞错
//  返空串——四源形态全臂：缺文件全空 / ESLint JSON 双形
//  （results 数组 + {results:[...]} 包装 + 非法 JSON catch）/
//  parseLint 文本双正则（文件行三形态 + issue 行 + 空行/杂行跳过）/
//  parseTSC（error|warning + 相对|绝对路径 join 臂））
// 手法：importOriginal 保真展开 fs mock（仅劫持 promises.readFile——
//  其余 fs 面不动，next/server 等同图模块不受扰）；按路径尾段路由
//  受控文本，未配置路径 reject（走 readFileSafe catch 臂）。
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';

const readFileMock = vi.hoisted(() => vi.fn());

vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>();
  return {
    ...actual,
    promises: {
      ...actual.promises,
      readFile: readFileMock,
    },
  };
});

import { GET as diagnosticsGET } from '../../api/diagnostics/route';

const LINT_TEXT = [
  './src/lib/foo.ts',
  '12:5  Warning:  unused var  @typescript-eslint/no-unused-vars',
  '30:1  Error:  unexpected any  @typescript-eslint/no-explicit-any',
  '',
  'packages/ai/src/bar.tsx:3:7 Warning: missing key react/jsx-key',
  '/abs/path/baz.js',
  'not-a-matching-line',
  '99:99 Error: orphan issue without file',
].join('\n');

const TSC_TEXT = [
  'src/lib/foo.ts(10,5): error TS2322: Type "x" is not assignable',
  '/abs/mod.ts(3,1): warning TS6133: declared but never used',
  'noise line',
].join('\n');

const ESLINT_JSON = JSON.stringify([
  {
    filePath: '/repo/src/a.ts',
    messages: [
      { severity: 2, line: 4, column: 1, message: 'err one', ruleId: 'no-any' },
      { severity: 1, line: 9, column: 3, message: 'warn one', ruleId: null },
    ],
    errorCount: 1,
    warningCount: 1,
  },
]);

beforeEach(() => {
  readFileMock.mockReset();
});

describe('api/diagnostics fs 链 W17', () => {
  it('全源缺文件：readFileSafe catch 臂 → 双源空诊断', async () => {
    readFileMock.mockRejectedValue(new Error('ENOENT'));
    const res = await diagnosticsGET();
    const j = await res.json();
    expect(j.sources.lint.summary).toEqual({ errorCount: 0, warningCount: 0, files: [] });
    expect(j.sources.typescript.summary).toEqual({ errorCount: 0, warningCount: 0, files: [] });
    expect(j.generatedAt).toBeTruthy();
    // lint path 报告 json 路径（jsonText 空串 → 取 lint 路径名）
    expect(j.sources.lint.path).toContain('lint-after-fix2.txt');
  });

  it('ESLint JSON 主源：messages 双 severity 臂 + ruleId 有无 + 包装对象形 + 汇总', async () => {
    readFileMock.mockImplementation((p: string) => {
      if (String(p).endsWith('diagnostics.json')) return Promise.resolve(ESLINT_JSON);
      return Promise.reject(new Error('ENOENT'));
    });
    const res = await diagnosticsGET();
    const j = await res.json();
    expect(j.sources.lint.path).toContain('diagnostics.json');
    expect(j.sources.lint.summary.errorCount).toBe(1);
    expect(j.sources.lint.summary.warningCount).toBe(1);
    expect(j.sources.lint.issues[0].rule).toBe('no-any');
    expect(j.sources.lint.issues[1].rule).toBeUndefined();
    expect(j.sources.lint.summary.files).toEqual([{ path: '/repo/src/a.ts', errorCount: 1, warningCount: 1 }]);
  });

  it('ESLint JSON 包装对象形（{results:[...]}）+ 非法 JSON catch 臂', async () => {
    readFileMock.mockImplementation((p: string) => {
      if (String(p).endsWith('diagnostics.json')) {
        return Promise.resolve(JSON.stringify({ results: [{ filePath: '/x/b.ts', messages: [], errorCount: 2, warningCount: 0 }] }));
      }
      return Promise.reject(new Error('ENOENT'));
    });
    let res = await diagnosticsGET();
    let j = await res.json();
    expect(j.sources.lint.summary.errorCount).toBe(0); // messages 空——errorCount 取 res.errorCount 落 fileMap
    expect(j.sources.lint.summary.files).toEqual([{ path: '/x/b.ts', errorCount: 2, warningCount: 0 }]);

    // 非法 JSON → parseESLintJSON catch → 空诊断
    readFileMock.mockImplementation((p: string) => {
      if (String(p).endsWith('diagnostics.json')) return Promise.resolve('{broken');
      return Promise.reject(new Error('ENOENT'));
    });
    res = await diagnosticsGET();
    j = await res.json();
    expect(j.sources.lint.summary.files).toEqual([]);
  });

  it('parseLint 文本源：文件行三形态 + Warning/Error 计数 + 空行/杂行/孤儿 issue 跳过', async () => {
    readFileMock.mockImplementation((p: string) => {
      if (String(p).endsWith('lint-after-fix2.txt')) return Promise.resolve(LINT_TEXT);
      return Promise.reject(new Error('ENOENT'));
    });
    const res = await diagnosticsGET();
    const j = await res.json();
    const lint = j.sources.lint;
    // 命中三行 issue：./src/lib/foo.ts 两条（1W1E）+ /abs/path/baz.js 1E
    // （bar.tsx:3:7 行不以扩展名结尾且非 digit 开头——双正则皆不中）
    expect(lint.summary.errorCount).toBe(2);
    expect(lint.summary.warningCount).toBe(1);
    const files = lint.summary.files as Array<{ path: string; errorCount: number; warningCount: number }>;
    const foo = files.find((f) => f.path === 'src/lib/foo.ts');
    expect(foo).toEqual({ path: 'src/lib/foo.ts', errorCount: 1, warningCount: 1 });
    const baz = files.find((f) => f.path === '/abs/path/baz.js');
    expect(baz).toEqual({ path: '/abs/path/baz.js', errorCount: 1, warningCount: 0 });
    expect(lint.issues.length).toBe(3);
  });

  it('parseTSC 源：error|warning 双档 + 相对路径 join cwd + 绝对路径直用 + 码前缀', async () => {
    readFileMock.mockImplementation((p: string) => {
      if (String(p).endsWith('tsc-errors.txt')) return Promise.resolve(TSC_TEXT);
      return Promise.reject(new Error('ENOENT'));
    });
    const res = await diagnosticsGET();
    const j = await res.json();
    const ts = j.sources.typescript;
    expect(ts.summary.errorCount).toBe(1);
    expect(ts.summary.warningCount).toBe(1);
    expect(ts.issues[0].code).toBe('TS2322');
    expect(ts.issues[0].abs).toContain('src/lib/foo.ts');
    expect(ts.issues[1].abs).toBe('/abs/mod.ts');
    expect(ts.summary.files).toEqual([
      { path: 'src/lib/foo.ts', errorCount: 1, warningCount: 0 },
      { path: '/abs/mod.ts', errorCount: 0, warningCount: 1 },
    ]);
  });

  it('三源齐备优先级：json 主源压 lint 文本 + tsc 独立并列', async () => {
    readFileMock.mockImplementation((p: string) => {
      const s = String(p);
      if (s.endsWith('diagnostics.json')) return Promise.resolve(ESLINT_JSON);
      if (s.endsWith('lint-after-fix2.txt')) return Promise.resolve(LINT_TEXT);
      if (s.endsWith('tsc-errors.txt')) return Promise.resolve(TSC_TEXT);
      return Promise.reject(new Error('ENOENT'));
    });
    const res = await diagnosticsGET();
    const j = await res.json();
    // json 主源优先——lint 源取 jsonPath
    expect(j.sources.lint.path).toContain('diagnostics.json');
    expect(j.sources.lint.summary.errorCount).toBe(1);
    expect(j.sources.typescript.summary.errorCount).toBe(1);
  });
});
