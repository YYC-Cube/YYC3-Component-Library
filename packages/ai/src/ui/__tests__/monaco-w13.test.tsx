/**
 * @file monaco-w13.test.tsx
 * @description W13 ui 矿二批——monaco-editor.tsx（124S 未触面）全臂开采。
 *   monaco-editor 包未安装（断链塌缩虚拟桩 id）→ vi.mock 工厂承接受控
 *   假 monaco（create 可注入 throw / onDidChangeModelContent 回调可控 /
 *   setValue/getValue/setTheme/setModelLanguage 全记录）——真渲染面全驱：
 *   MonacoEditor 挂载链/值-主题-语言三更新 effect/onChange 回调链/错误
 *   边界重试恢复/ref 卸载清理 + FallbackEditor + SmartEditor 降级链。
 * 结构性登记（jsdom 测试语境）：
 *   ① useImperativeHandle deps [] —— handle 工厂在 mount 提交时即求值，
 *     editorRef.current 尚为 null → ref.current 恒 null（编辑器实例句柄失效）；
 *   ② !mounted 占位分支在 RTL act 同步刷 effect 下不可达（SSR/水合语境专属）；
 *   ③ 默认 options = {} 每渲染新身份 → 父组件任意重渲染即重初始化
 *     （本测试以模块级常量 options 钉稳身份获取确定性计数；重试按钮恢复
 *     恰依赖该特性：resetError 重渲染触发 init effect 重跑）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-12
 * @updated 2026-12-12
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, ui, monaco, editor, stub, w13
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';

import {
  stubIntersectionObserver,
  stubResizeObserver,
  stubPointerCapture,
  stubMatchMedia,
  stubElementFromPoint,
  silenceConsole,
} from '../../../../ui/src/__tests__/helpers';

/* 受控假 monaco——vi.hoisted 共享态（工厂与测试双向可达） */
const monacoControl = vi.hoisted(() => {
  return {
    shouldThrow: false,
    throwWith: null as Error | null,
    createCalls: 0,
    createdEditors: [] as Array<Record<string, unknown>>,
    createArgs: [] as Array<Record<string, unknown>>,
    themeCalls: [] as string[],
    langCalls: [] as string[],
    reset() {
      this.shouldThrow = false;
      this.throwWith = null;
      this.createCalls = 0;
      this.createdEditors = [];
      this.createArgs = [];
      this.themeCalls = [];
      this.langCalls = [];
    },
  };
});

vi.mock('monaco-editor', () => {
  const makeEditor = (initialValue = '') => {
    const listeners: Array<() => void> = [];
    const editor: Record<string, unknown> = {
      disposed: false,
      currentValue: initialValue,
      listeners,
      onDidChangeModelContent(cb: () => void) {
        listeners.push(cb);
        return { dispose: () => undefined };
      },
      getValue() {
        return editor.currentValue;
      },
      setValue(v: string) {
        editor.currentValue = v;
        editor.setValueCalls = ((editor.setValueCalls as number) ?? 0) + 1;
      },
      getModel() {
        return { id: 'fake-model' };
      },
      dispose() {
        editor.disposed = true;
      },
    };
    monacoControl.createdEditors.push(editor);
    return editor;
  };
  const monaco = {
    editor: {
      create(...args: unknown[]) {
        monacoControl.createCalls++;
        const opts = (args[1] ?? {}) as Record<string, unknown>;
        monacoControl.createArgs.push(opts);
        if (monacoControl.shouldThrow) {
          throw monacoControl.throwWith ?? new Error('monaco create failed');
        }
        return makeEditor(String(opts.value ?? ''));
      },
      setTheme(theme: string) {
        monacoControl.themeCalls.push(theme);
      },
      setModelLanguage(_model: unknown, lang: string) {
        monacoControl.langCalls.push(lang);
      },
    },
  };
  return { default: monaco, editor: monaco.editor };
});

import { MonacoEditor, FallbackEditor, SmartEditor } from '../monaco-editor';

/* 模块级常量 options——钉稳 initializeMonaco 依赖身份（确定性计数前提） */
const STABLE_OPTIONS = { lineNumbers: 'off' };

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  monacoControl.reset();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function settle(ms = 160) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

describe('W13 MonacoEditor 全臂', () => {
  it('挂载链：100ms 延迟 init → create 成功 → onMount 双参回调 + 加载态消散 + options 合并传入', async () => {
    const onMount = vi.fn();
    const { container } = render(
      <MonacoEditor value="const a = 1" language="typescript" theme="vs-dark" options={STABLE_OPTIONS} onMount={onMount} />,
    );
    // RTL act 同步刷 effect——!mounted 占位不可达（结构性登记）
    await settle();
    expect(monacoControl.createCalls).toBe(1);
    const editor = monacoControl.createdEditors[0];
    expect(editor.disposed).toBe(false);
    // onMount(editor, monaco) 双参
    expect(onMount).toHaveBeenCalledTimes(1);
    expect(onMount.mock.calls[0][0]).toBe(editor);
    expect(onMount.mock.calls[0][1]).toBeTruthy();
    // 加载遮罩消散（isLoading false → 无「加载编辑器...」）
    expect(container.textContent).not.toContain('加载编辑器...');
    expect(container.textContent).not.toContain('编辑器加载失败');
    // 容器落位 + MonacoEnvironment 配置 + options 合并（lineNumbers: 'off' 覆盖默认 'on'）
    expect(container.querySelector('div.relative')).not.toBeNull();
    expect((window as unknown as { MonacoEnvironment?: unknown }).MonacoEnvironment).toBeTruthy();
    // ref 句柄：useImperativeHandle deps [] —— 工厂 mount 时求值，editorRef 尚 null
    const ref = React.createRef<any>();
    const { unmount } = render(<MonacoEditor value="x" options={STABLE_OPTIONS} ref={ref} />);
    await settle();
    expect(ref.current).toBeNull();
    unmount();
  });

  it('value 变更链：prop 变化 → init effect 重建二次 create（新实例 value=v2）', async () => {
    const { rerender } = render(<MonacoEditor value="v1" options={STABLE_OPTIONS} />);
    await settle();
    expect(monacoControl.createCalls).toBe(1);
    rerender(<MonacoEditor value="v2" options={STABLE_OPTIONS} />);
    await settle();
    // init effect 依赖 value → 二次 create，新实例携带 v2
    expect(monacoControl.createCalls).toBe(2);
    expect(monacoControl.createdEditors[1].currentValue).toBe('v2');
    /* 结构性死臂登记：值更新 effect（224-236，value !== getValue → setValue）
     * 自败依赖——value ∈ initializeMonaco deps，prop 变更先经 init effect
     * （声明序在前）cleanup 置空 editorRef.current，值更新 effect 轮到时
     * 守卫 editorRef.current 已 null，任何 prop 驱动路径均不可达。 */
    void monacoControl.createdEditors[0];
  });

  it('theme/language 变更链：编辑器按新 theme/language 重建（create args 携带）', async () => {
    const { rerender } = render(<MonacoEditor value="x" theme="vs-dark" language="typescript" options={STABLE_OPTIONS} />);
    await settle();
    rerender(<MonacoEditor value="x" theme="light" language="javascript" options={STABLE_OPTIONS} />);
    await settle();
    expect(monacoControl.createCalls).toBe(2);
    expect(monacoControl.createArgs[1]?.theme).toBe('light');
    expect(monacoControl.createArgs[1]?.language).toBe('javascript');
    /* 结构性死臂登记：主题/语言更新 effect（239-261，setTheme/setModelLanguage）
     * 同上自败依赖——theme/language ∈ init deps，cleanup 先置空 editorRef，
     * 更新 effect 守卫双 ref 恒一空，prop 驱动路径不可达。 */
    void monacoControl.themeCalls;
  });

  it('onChange 回调链：onDidChangeModelContent 注册回调触发 → onChange(getValue())', async () => {
    const onChange = vi.fn();
    render(<MonacoEditor value="seed" onChange={onChange} options={STABLE_OPTIONS} />);
    await settle();
    const editor = monacoControl.createdEditors[0];
    editor.currentValue = 'typed-content';
    const listeners = editor.listeners as Array<() => void>;
    expect(listeners.length).toBe(1);
    listeners[0]();
    expect(onChange).toHaveBeenCalledWith('typed-content');
  });

  it('错误边界：create throw → 编辑器加载失败 UI → 重试恢复真臂（resetError 重渲染 → init 重跑）+ 刷新页面钮', async () => {
    monacoControl.shouldThrow = true;
    monacoControl.throwWith = new Error('W13 注入失败');
    const { container } = render(<MonacoEditor value="x" />);
    await settle();
    expect(container.textContent).toContain('编辑器加载失败');
    expect(container.textContent).toContain('W13 注入失败');
    const initialCreates = monacoControl.createCalls;
    // 错误态双钮在册（重试/刷新页面——window.location.reload 臂 jsdom 导航禁用不点）
    const findBtn = (text: string) =>
      Array.from(container.querySelectorAll('button')).find((b) => (b.textContent ?? '').includes(text));
    expect(findBtn('重试')).toBeTruthy();
    expect(findBtn('刷新页面')).toBeTruthy();
    // 重试（默认 options 新身份 → resetError 重渲染 → init effect 重跑 → 仍 throw）
    fireEvent.click(findBtn('重试')!);
    await settle();
    expect(container.textContent).toContain('编辑器加载失败');
    expect(monacoControl.createCalls).toBeGreaterThan(initialCreates);
    // 修复注入 → 重试恢复（create 成功 → 错误 UI 消散）
    monacoControl.shouldThrow = false;
    fireEvent.click(findBtn('重试')!);
    await settle();
    expect(container.textContent).not.toContain('编辑器加载失败');
    expect(monacoControl.createdEditors.length).toBeGreaterThanOrEqual(1);
  });

  it('卸载清理：未等定时器即卸载（clearTimeout 臂）+ 等挂载后卸载（editor dispose 真臂）', async () => {
    const { unmount } = render(<MonacoEditor value="bye" options={STABLE_OPTIONS} />);
    unmount();
    await settle();
    expect(monacoControl.createCalls).toBe(0);
    const { unmount: unmount2 } = render(<MonacoEditor value="bye2" options={STABLE_OPTIONS} />);
    await settle();
    const editor = monacoControl.createdEditors[0];
    unmount2();
    expect(editor.disposed).toBe(true);
  });
});

describe('W13 FallbackEditor 全臂', () => {
  it('渲染语言徽标 + textarea 输入 onChange 链 + readOnly 形态 + value 同步', async () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<FallbackEditor value="initial" language="python" onChange={onChange} />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    // 语言徽标（右上角 textContent）+ textarea（placeholder 走属性断言——手法库）
    expect(container.textContent).toContain('python');
    expect(container.querySelector('textarea[placeholder="在此输入代码..."]')).not.toBeNull();
    const ta = container.querySelector('textarea')!;
    fireEvent.change(ta, { target: { value: 'print("w13")' } });
    expect(onChange).toHaveBeenCalledWith('print("w13")');
    // readOnly 形态
    const { container: ro } = render(<FallbackEditor value="ro" readOnly />);
    expect(ro.querySelector('textarea.cursor-not-allowed')).not.toBeNull();
    // value prop 变更同步（mounted 后 useEffect setCode）
    rerender(<FallbackEditor value="synced" language="python" onChange={onChange} />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect((container.querySelector('textarea') as HTMLTextAreaElement).value).toBe('synced');
  });
});

describe('W13 SmartEditor 降级链', () => {
  it('monaco 路径：props.onMount 透传调用 + 编辑器渲染（非 textarea）', async () => {
    const onMount = vi.fn();
    const { container } = render(<SmartEditor value="smart" options={STABLE_OPTIONS} onMount={onMount} />);
    await settle();
    expect(monacoControl.createCalls).toBe(1);
    expect(onMount).toHaveBeenCalledTimes(1);
    expect(container.querySelector('textarea')).toBeNull();
    expect(container.textContent).not.toContain('编辑器加载失败');
  });

  it('onMount throw → 降级 FallbackEditor（内层包装捕获 + setUseMonaco(false) 臂）', async () => {
    const onMount = vi.fn(() => {
      throw new Error('onMount boom');
    });
    const { container } = render(<SmartEditor value="fallback-me" onMount={onMount} />);
    await settle();
    // 包装 catch → console.warn（silenced）+ setUseMonaco(false) → 后备编辑器
    expect(container.querySelector('textarea')).not.toBeNull();
    // 后备 textarea 可输入（降级后功能可用）
    const ta = container.querySelector('textarea')!;
    fireEvent.change(ta, { target: { value: 'after-fallback' } });
    expect((ta as HTMLTextAreaElement).value).toBe('after-fallback');
  });

  it('props.onMount 缺省（undefined 透传守卫臂）', async () => {
    const { container } = render(<SmartEditor value="no-cb" options={STABLE_OPTIONS} />);
    await settle();
    expect(monacoControl.createCalls).toBe(1);
    expect(container.querySelector('textarea')).toBeNull();
  });
});
