// ============================================================
// YYC³ · @yyc3/ai 批次③ W20 · 结构臂维持项复核——monaco 新可达臂 +
//   model-3d 色彩空间双回退链（W19 输入清单复核甄别转采）
// 复核甄别结论（coverage-ai-w19 口径）：
//  · monaco-editor 余 20S（104/124）：W13 ①②③结构性登记维持——
//    ① useImperativeHandle deps [] ref 恒 null；② !mounted 占位分支
//    RTL act 同步刷 effect 不可达（SSR 专属）；③ 默认 options={} 新
//    身份（已用作测试钉稳手段）。值/主题/语言三更新 effect 自败依赖
//    死臂维持（value/theme/language ∈ init deps，cleanup 先置空 ref）
//    + 重初始化「清理现有编辑器」臂（cleanup 恒先置空 editorRef，
//    initializeMonaco 入口处 ref 恒 null——prop 驱动不可达，竞态专属）。
//    本批新甄别七可达臂（W13 未触）：onMount 直抛内层 catch / create
//    抛非 Error 回退 Error / 卸载 dispose 抛错 catch / onChange
//    getValue 抛错 catch / 刷新页面按钮点击（jsdom navigation 未实现
//    仅虚拟台告警不抛——可达）/ readOnly 透传 / height/width/className
//  · model-3d-preview 余 7S（143/150）：= 色彩空间双回退链（48-60）——
//    try(outputColorSpace) / catch→try(outputEncoding) / catch→warn。
//    新甄别可达：SRGBColorSpace 抛错 getter + outputEncoding 只读访问器
//    （strict 模式赋值 TypeError）→ 全链贯通。W19 resize 臂已补（维持）
// 手法（复用 + 新登记）：
//  · ★ bare import union mock 唯一锚键（W20 新登记）：未装包断链
//    bare import（monaco-editor / three / three/examples/jsm/*）经
//    vitest.config 虚拟桩插件全塌缩唯一 STUB_ID——vi.mock 以解析后
//    ID 为键，同文件双注册相互顶替（后注册者通吃，先注册者 import
//    期即 'No "editor" export' AccessError——本批首轮实证）。单文件
//    跨 monaco+model-3d 双源必须单厂双面供齐（three 面 + monaco 面
//    同一 namespace），与 @/ 断链 union mock 纪律同构
//  · W13 monaco 受控假件 / W13 three 假件仿制滚动；访问器陷阱
//    （getter throw + 无 setter 只读访问器——strict 赋值 TypeError 注入点）
// ============================================================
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

/* ─── bare import union mock 唯一锚键（唯一注册——STUB_ID 单厂双面）─── */
const monacoControl = vi.hoisted(() => {
  return {
    shouldThrow: false,
    throwWith: null as unknown,
    createCalls: 0,
    createdEditors: [] as Array<Record<string, unknown>>,
    createArgs: [] as Array<Record<string, unknown>>,
    reset() {
      this.shouldThrow = false;
      this.throwWith = null;
      this.createCalls = 0;
      this.createdEditors = [];
      this.createArgs = [];
    },
  };
});

const threeControl = vi.hoisted(() => ({
  rendererDisposeCalls: 0,
  controlsDisposeCalls: 0,
  rafCallbacks: [] as Array<() => void>,
  rafId: 1,
  reset() {
    this.rendererDisposeCalls = 0;
    this.controlsDisposeCalls = 0;
    this.rafCallbacks = [];
    this.rafId = 1;
  },
}));

vi.mock('three', () => {
  /* —— three 面（model-3d-preview）—— */
  class FakeVector3 {
    x = 0;
    y = 0;
    z = 0;
    set(x: number, y: number, z: number) {
      this.x = x;
      this.y = y;
      this.z = z;
      return this;
    }
    multiplyScalar(s: number) {
      this.x *= s;
      this.y *= s;
      this.z *= s;
      return this;
    }
  }
  class FakeEuler {
    x = 0;
    y = 0;
    z = 0;
  }
  class FakeObject3D {
    position = new FakeVector3();
    rotation = new FakeEuler();
    scale = new FakeVector3();
    userData: Record<string, unknown> = {};
    children: unknown[] = [];
    castShadow = false;
    receiveShadow = false;
    material: unknown = null;
    traverse(cb: (child: unknown) => void) {
      cb(this);
    }
  }
  class FakeScene extends FakeObject3D {
    background: unknown = null;
    add(obj: unknown) {
      this.children.push(obj);
    }
    remove(obj: unknown) {
      this.children = this.children.filter((c) => c !== obj);
    }
  }
  class FakeMesh extends FakeObject3D {}
  class FakeCamera extends FakeObject3D {
    aspect = 1;
    updateProjectionMatrix() {}
  }
  class FakeLight extends FakeObject3D {
    shadow = { mapSize: { width: 0, height: 0 } };
  }
  const canvas = document.createElement('canvas');
  class FakeWebGLRenderer {
    domElement = canvas;
    shadowMap = { enabled: false, type: null as unknown };
    // 访问器陷阱：无 setter 只读——strict 模式赋值 TypeError（双回退内层臂）
    get outputEncoding() {
      return 3000;
    }
    setSize() {}
    render() {}
    dispose() {
      threeControl.rendererDisposeCalls++;
    }
  }
  class FakeOrbitControls {
    enableDamping = false;
    dampingFactor = 0;
    maxDistance = 0;
    minDistance = 0;
    update() {}
    dispose() {
      threeControl.controlsDisposeCalls++;
    }
  }
  const exports: Record<string, unknown> = {
    Scene: FakeScene,
    Color: class {},
    PerspectiveCamera: FakeCamera,
    WebGLRenderer: FakeWebGLRenderer,
    AmbientLight: FakeLight,
    DirectionalLight: FakeLight,
    PlaneGeometry: class {},
    BoxGeometry: class {},
    MeshLambertMaterial: class {},
    MeshPhongMaterial: class {},
    Mesh: FakeMesh,
    Vector3: FakeVector3,
    Box3: class {
      setFromObject() {
        return this;
      }
      getSize(v: FakeVector3) {
        return v;
      }
      getCenter(v: FakeVector3) {
        return v;
      }
    },
    LoadingManager: class {
      onError: ((url: string) => void) | null = null;
    },
    GLTFLoader: class {},
    OBJLoader: class {},
    OrbitControls: FakeOrbitControls,
    PCFSoftShadowMap: 1,
    DoubleSide: 2,
  };
  // 访问器陷阱：SRGBColorSpace 读取即抛（双回退外层臂——RHS 求值先抛）
  Object.defineProperty(exports, 'SRGBColorSpace', {
    enumerable: true,
    get() {
      throw new Error('srgb unsupported');
    },
  });

  /* —— monaco 面（monaco-editor）：同一 namespace 双面供齐 —— */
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
  const monacoEditor = {
    create(...args: unknown[]) {
      monacoControl.createCalls++;
      const opts = (args[1] ?? {}) as Record<string, unknown>;
      monacoControl.createArgs.push(opts);
      if (monacoControl.shouldThrow) {
        throw monacoControl.throwWith ?? new Error('monaco create failed');
      }
      return makeEditor(String(opts.value ?? ''));
    },
    setTheme() {},
    setModelLanguage() {},
  };
  exports.default = { editor: monacoEditor };
  exports.editor = monacoEditor;

  return exports;
});

import { MonacoEditor } from '../monaco-editor';
import Model3DPreview from '../model-3d-preview';

const STABLE_OPTIONS = { lineNumbers: 'off' };

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  monacoControl.reset();
  threeControl.reset();
  window.requestAnimationFrame = ((cb: () => void) => {
    threeControl.rafCallbacks.push(cb);
    return threeControl.rafId++;
  }) as typeof window.requestAnimationFrame;
  window.cancelAnimationFrame = (() => undefined) as typeof window.cancelAnimationFrame;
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

describe('W20 MonacoEditor 新可达臂', () => {
  it('onMount 直抛内层 catch：错误回调不炸组件（编辑器照常落位，非 SmartEditor 降级链）', async () => {
    const onMount = vi.fn(() => {
      throw new Error('W20 mount boom');
    });
    const { container } = render(<MonacoEditor value="x" onMount={onMount} options={STABLE_OPTIONS} />);
    await settle();
    // 内层 try/catch 吞抛 → console.warn（silenced）→ isLoading false → 编辑器正常渲染
    expect(onMount).toHaveBeenCalledTimes(1);
    expect(container.textContent).not.toContain('编辑器加载失败');
    expect(container.querySelector('div.relative')).not.toBeNull();
    expect(monacoControl.createCalls).toBe(1);
  });

  it('create 抛非 Error：captureError 回退 new Error("Monaco 初始化失败") 错误面', async () => {
    monacoControl.shouldThrow = true;
    monacoControl.throwWith = 'w20-string-boom'; // 非 Error → instanceof 分支 false 臂
    const { container } = render(<MonacoEditor value="x" />);
    await settle();
    expect(container.textContent).toContain('编辑器加载失败');
    expect(container.textContent).toContain('Monaco 初始化失败'); // 回退文案（非注入串）
    expect(container.textContent).not.toContain('w20-string-boom');
  });

  it('卸载 dispose 抛错臂：catch → warn → editorRef 置空（卸载链不炸）', async () => {
    const { unmount } = render(<MonacoEditor value="boom-dispose" options={STABLE_OPTIONS} />);
    await settle();
    const editor = monacoControl.createdEditors[0];
    editor.dispose = () => {
      throw new Error('dispose boom');
    };
    expect(() => unmount()).not.toThrow();
    await settle(20);
    // 抛错点先于 disposed 标记——标记未置位即证 catch 臂真跑
    expect(editor.disposed).toBe(false);
  });

  it('onChange getValue 抛错臂：listener 触发 → catch → warn → onChange 不回调', async () => {
    const onChange = vi.fn();
    render(<MonacoEditor value="seed" onChange={onChange} options={STABLE_OPTIONS} />);
    await settle();
    const editor = monacoControl.createdEditors[0];
    editor.getValue = () => {
      throw new Error('getValue boom');
    };
    const listeners = editor.listeners as Array<() => void>;
    expect(listeners.length).toBe(1);
    expect(() => listeners[0]()).not.toThrow();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('刷新页面按钮点击臂：jsdom navigation 未实现仅虚拟台告警（不抛）——按钮可达', async () => {
    monacoControl.shouldThrow = true;
    const { container } = render(<MonacoEditor value="x" />);
    await settle();
    const reloadBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      (b.textContent ?? '').includes('刷新页面'),
    );
    expect(reloadBtn).toBeTruthy();
    expect(() => fireEvent.click(reloadBtn!)).not.toThrow();
    await settle(20);
    // 错误态维持（reload 未真执行）
    expect(container.textContent).toContain('编辑器加载失败');
  });

  it('readOnly 透传臂 + height/width/className 三 prop 落位', async () => {
    const { container } = render(
      <MonacoEditor value="ro" readOnly height="h-40" width="w-1/2" className="w20-monaco" options={STABLE_OPTIONS} />,
    );
    await settle();
    expect(monacoControl.createArgs[0]?.readOnly).toBe(true);
    expect(container.querySelector('.w20-monaco')).not.toBeNull();
    expect(container.querySelector('.h-40')).not.toBeNull();
    expect(container.querySelector('.w-1\\/2')).not.toBeNull();
  });
});

describe('W20 Model3DPreview 色彩空间双回退链', () => {
  it('外层 catch + 内层 catch 全贯通：SRGBColorSpace 抛错 getter + outputEncoding 只读访问器', async () => {
    const { container, unmount } = render(<Model3DPreview />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    // 双回退后渲染链继续：场景装配 + 控制提示落位（无错误 UI）
    expect(container.textContent).toContain('鼠标拖拽旋转');
    expect(container.querySelector('canvas')).not.toBeNull();
    // 卸载清理链（renderer/controls dispose）不受回退影响
    unmount();
    expect(threeControl.rendererDisposeCalls).toBe(1);
    expect(threeControl.controlsDisposeCalls).toBe(1);
  });
});
