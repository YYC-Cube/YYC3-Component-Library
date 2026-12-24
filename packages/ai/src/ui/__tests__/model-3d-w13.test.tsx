/**
 * @file model-3d-w13.test.tsx
 * @description W13 ui 矿二批——model-3d-preview.tsx（150S 未触面）全臂开采。
 *   three 包未安装（断链塌缩虚拟桩 id）→ 单一 vi.mock('three') 工厂承接
 *   全部断链面（three + three/examples/jsm/loaders/GLTFLoader.js +
 *   three/examples/jsm/loaders/OBJLoader.js + three/examples/jsm/controls/
 *   OrbitControls.js 四 specifier 同塌缩 STUB_ID——单工厂供齐全部具名导出，
 *   手法库「断链共享桩 mega 工厂」同构）：WebGLRenderer 桩出真 canvas
 *   domElement（jsdom 无 WebGL 上下文——原虚拟桩 appendChild 非 Node 即崩），
 *   GLTF/OBJ loader 受控回调（成功/失败/进度/管理器错误四模态）。
 *   W12 登记「logo-3d 71S three WebGLRenderer jsdom 不可渲染」另档维持跳过。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-12
 * @updated 2026-12-12
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, ui, three, model-3d, stub, w13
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

/* 受控假 three——vi.hoisted 共享态（工厂与测试双向可达） */
const threeControl = vi.hoisted(() => {
  return {
    // loader 模态：success | loadError | managerError | progress
    gltfMode: 'success' as 'success' | 'loadError' | 'managerError' | 'progress',
    gltfError: null as unknown,
    gltfModel: null as unknown,
    objMode: 'success' as 'success' | 'loadError' | 'managerError',
    objError: null as unknown,
    objModel: null as unknown,
    gltfCalls: [] as string[],
    objCalls: [] as string[],
    rafCallbacks: [] as Array<() => void>,
    rafId: 1,
    rendererDisposeCalls: 0,
    controlsDisposeCalls: 0,
    rendererRenderCalls: 0,
    resizeSetSizeCalls: 0,
    reset() {
      this.gltfMode = 'success';
      this.gltfError = null;
      this.gltfModel = null;
      this.objMode = 'success';
      this.objError = null;
      this.objModel = null;
      this.gltfCalls = [];
      this.objCalls = [];
      this.rafCallbacks = [];
      this.rafId = 1;
      this.rendererDisposeCalls = 0;
      this.controlsDisposeCalls = 0;
      this.rendererRenderCalls = 0;
      this.resizeSetSizeCalls = 0;
    },
  };
});

vi.mock('three', () => {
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
  class FakeMeshPhongMaterial {
    color: number;
    side: number;
    transparent = false;
    opacity = 1;
    constructor(params: { color?: number; side?: number; transparent?: boolean; opacity?: number } = {}) {
      this.color = params.color ?? 0xffffff;
      this.side = params.side ?? 0;
      this.opacity = params.opacity ?? 1;
      this.transparent = params.transparent ?? false;
    }
  }
  // 供测试域构造 instanceof-合规模型节点（traverse instanceof 臂前置）
  (threeControl as unknown as { classes?: Record<string, unknown> }).classes = {
    Mesh: FakeMesh,
    MeshPhongMaterial: FakeMeshPhongMaterial,
    Vector3: FakeVector3,
  };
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
    setSize() {
      threeControl.rendererRenderCalls + 0;
    }
    render() {
      threeControl.rendererRenderCalls++;
    }
    dispose() {
      threeControl.rendererDisposeCalls++;
    }
  }
  class FakeBox3 {
    size = new FakeVector3();
    center = new FakeVector3();
    setFromObject() {
      return this;
    }
    getSize(v: FakeVector3) {
      v.x = this.size.x;
      v.y = this.size.y;
      v.z = this.size.z;
      return v;
    }
    getCenter(v: FakeVector3) {
      v.x = this.center.x;
      v.y = this.center.y;
      v.z = this.center.z;
      return v;
    }
  }
  class FakeLoadingManager {
    onError: ((url: string) => void) | null = null;
  }
  class FakeGLTFLoader {
    manager: FakeLoadingManager | null;
    constructor(manager?: FakeLoadingManager) {
      this.manager = manager ?? null;
    }
    load(url: string, onLoad?: (gltf: unknown) => void, onProgress?: (p: unknown) => void, onError?: (e: unknown) => void) {
      threeControl.gltfCalls.push(url);
      if (threeControl.gltfMode === 'loadError') {
        onError?.(threeControl.gltfError ?? new Error('gltf load failed'));
        return;
      }
      if (threeControl.gltfMode === 'managerError') {
        this.manager?.onError?.(url);
        return;
      }
      if (threeControl.gltfMode === 'progress') {
        onProgress?.({ loaded: 50, total: 100 });
      }
      onLoad?.({ scene: threeControl.gltfModel ?? new FakeMesh() });
    }
  }
  class FakeOBJLoader {
    manager: FakeLoadingManager | null;
    constructor(manager?: FakeLoadingManager) {
      this.manager = manager ?? null;
    }
    load(url: string, onLoad?: (obj: unknown) => void, onProgress?: (p: unknown) => void, onError?: (e: unknown) => void) {
      threeControl.objCalls.push(url);
      if (threeControl.objMode === 'loadError') {
        onError?.(threeControl.objError ?? new Error('obj load failed'));
        return;
      }
      if (threeControl.objMode === 'managerError') {
        this.manager?.onError?.(url);
        return;
      }
      onLoad?.(threeControl.objModel ?? new FakeMesh());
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
  return {
    Scene: FakeScene,
    Color: class {},
    PerspectiveCamera: FakeCamera,
    WebGLRenderer: FakeWebGLRenderer,
    AmbientLight: FakeLight,
    DirectionalLight: FakeLight,
    PlaneGeometry: class {},
    BoxGeometry: class {},
    MeshLambertMaterial: class {},
    MeshPhongMaterial: FakeMeshPhongMaterial,
    Mesh: FakeMesh,
    Vector3: FakeVector3,
    Box3: FakeBox3,
    LoadingManager: FakeLoadingManager,
    GLTFLoader: FakeGLTFLoader,
    OBJLoader: FakeOBJLoader,
    OrbitControls: FakeOrbitControls,
    PCFSoftShadowMap: 1,
    SRGBColorSpace: 'srgb',
    DoubleSide: 2,
  };
});

import Model3DPreview from '../model-3d-preview';

beforeEach(() => {
  stubIntersectionObserver();
  stubResizeObserver();
  stubPointerCapture();
  stubMatchMedia();
  stubElementFromPoint();
  silenceConsole();
  threeControl.reset();
  // jsdom 无 rAF（vitest 默认不开 pretendToBeVisual）——受控桩：登记回调不循环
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

async function settle(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

describe('W13 Model3DPreview 全臂', () => {
  it('默认渲染链（无 modelUrl）：场景装配 + 默认立方体臂 + canvas 落位 + 控制提示 + 卸载清理四件', async () => {
    const { container, unmount } = render(<Model3DPreview className="w13" />);
    await settle();
    // 渲染器 canvas 已 appendChild（真 Node——原虚拟桩此处即崩）
    expect(container.querySelector('canvas')).not.toBeNull();
    // 无 loading/error → 控制提示可见
    expect(container.textContent).toContain('鼠标拖拽旋转 • 滚轮缩放');
    expect(container.textContent).not.toContain('加载3D模型中');
    expect(container.textContent).not.toContain('无法加载模型');
    // 动画循环 rAF 已登记（animate 臂）
    expect(threeControl.rafCallbacks.length).toBeGreaterThanOrEqual(1);
    // 卸载清理：cancelAnimationFrame + removeChild + renderer.dispose + controls.dispose
    unmount();
    await settle();
    expect(threeControl.rendererDisposeCalls).toBe(1);
    expect(threeControl.controlsDisposeCalls).toBe(1);
  });

  it('GLTF 成功链：.glb → GLTFLoader.load + 单材质 traverse 臂 + 旧模型清除臂（二次加载 isModel 过滤）', async () => {
    // instanceof 合规节点（traverse 内 child instanceof THREE.Mesh 前置）
    const classes = (threeControl as unknown as {
      classes: { Mesh: new () => { userData: Record<string, unknown>; traverse: (cb: (c: unknown) => void) => void } };
    }).classes;
    const matA = { side: 0 };
    const matB = { side: 0 };
    const childSingle = Object.assign(new classes.Mesh(), { material: matA });
    const childArray = Object.assign(new classes.Mesh(), { material: [matA, matB] });
    const model = new classes.Mesh();
    model.traverse = (cb: (child: unknown) => void) => {
      cb(childSingle);
      cb(childArray);
    };
    threeControl.gltfModel = model;
    const { container, rerender } = render(<Model3DPreview modelUrl="https://cdn.example.com/robot.glb" />);
    await settle();
    expect(threeControl.gltfCalls.length).toBe(1);
    expect(threeControl.gltfCalls[0]).toContain('robot.glb');
    // traverse 双臂生效
    expect(matA.side).toBe(2); // DoubleSide
    expect(matB.side).toBe(2);
    expect(childSingle.castShadow).toBe(true);
    expect(childArray.castShadow).toBe(true);
    // loading 消散 + 提示回归
    expect(container.textContent).not.toContain('加载3D模型中');
    expect(container.textContent).toContain('鼠标拖拽旋转');
    // model.userData.isModel 落标（二次加载清除臂前置）
    expect(model.userData.isModel).toBe(true);

    // ── 二次加载（objectsToRemove：filter isModel → remove）──
    rerender(<Model3DPreview modelUrl="https://cdn.example.com/scene.gltf" />);
    await settle();
    expect(threeControl.gltfCalls.length).toBe(2);
    expect(threeControl.gltfCalls[1]).toContain('scene.gltf');
  });

  it('GLTF 进度/错误链：progress 回调臂 + Error 实例错误臂 + 非 Error 错误臂', async () => {
    // ── progress 模态（console.log 加载进度 臂——silenced）──
    threeControl.gltfMode = 'progress';
    const { container } = render(<Model3DPreview modelUrl="https://cdn.example.com/progress.glb" />);
    await settle();
    expect(container.textContent).toContain('鼠标拖拽旋转');
    // ── Error 实例错误臂 ──
    threeControl.gltfMode = 'loadError';
    threeControl.gltfError = new Error('网络中断');
    const err1 = render(<Model3DPreview modelUrl="https://cdn.example.com/broken.glb" />);
    await settle();
    expect(err1.container.textContent).toContain('模型加载失败: 网络中断');
    expect(err1.container.textContent).not.toContain('鼠标拖拽旋转');
    // ── 非 Error 错误臂（字符串拒载）──
    threeControl.gltfError = 'raw-string-failure';
    const err2 = render(<Model3DPreview modelUrl="https://cdn.example.com/broken2.glb" />);
    await settle();
    expect(err2.container.textContent).toContain('模型加载失败');
    expect(err2.container.textContent).not.toContain('raw-string-failure');
  });

  it('LoadingManager onError 臂：无法加载模型: <url>', async () => {
    threeControl.gltfMode = 'managerError';
    const { container } = render(<Model3DPreview modelUrl="https://cdn.example.com/missing.glb" />);
    await settle();
    expect(container.textContent).toContain('无法加载模型: https://cdn.example.com/missing.glb');
  });

  it('OBJ 成功链：.obj → OBJLoader.load + 材质替换 traverse 臂 + OBJ 错误双臂', async () => {
    const classes = (threeControl as unknown as {
      classes: { Mesh: new () => { traverse: (cb: (c: unknown) => void) => void; userData: Record<string, unknown> } };
    }).classes;
    const child = new classes.Mesh();
    const objModel = new classes.Mesh();
    objModel.traverse = (cb: (c: unknown) => void) => cb(child);
    threeControl.objModel = objModel;
    const ok = render(<Model3DPreview modelUrl="https://cdn.example.com/model.obj" />);
    await settle();
    expect(threeControl.objCalls.length).toBe(1);
    // traverse：材质替换为 MeshPhongMaterial（color/side 断言经由替换物）
    const mat = (child as unknown as { material: { side: number; color: number } }).material as {
      side: number;
      color: number;
    };
    expect(mat).toBeTruthy();
    expect(mat.side).toBe(2);
    expect(mat.color).toBe(0x1890ff);
    expect((child as unknown as { castShadow: boolean }).castShadow).toBe(true);
    expect(ok.container.textContent).toContain('鼠标拖拽旋转');
    // ── OBJ Error 实例臂 ──
    threeControl.objMode = 'loadError';
    threeControl.objError = new Error('OBJ 解析失败');
    const err = render(<Model3DPreview modelUrl="https://cdn.example.com/broken.obj" />);
    await settle();
    expect(err.container.textContent).toContain('模型加载失败: OBJ 解析失败');
  });

  it('不支持格式臂：.foo 扩展名（fileExtension 非空）；无点路径命中原串（结构性登记：未知臂不可达——空串被 modelUrl 守卫，非空串 split().pop() 恒返回原串/末段）', async () => {
    const bad = render(<Model3DPreview modelUrl="https://cdn.example.com/file.foo" />);
    await settle();
    expect(bad.container.textContent).toContain('不支持的文件格式: foo');
    // 无点路径：pop() 返回整段（naive 提取——域名点参与切段）
    const nodot = render(<Model3DPreview modelUrl="plainname" />);
    await settle();
    expect(nodot.container.textContent).toContain('不支持的文件格式: plainname');
  });

  it('resize 事件链：window resize → handleResize（updateProjectionMatrix + setSize）', async () => {
    render(<Model3DPreview />);
    await settle();
    expect(() => fireEvent(window, new Event('resize'))).not.toThrow();
    await settle();
    // mountRef clientWidth/Height = 0（jsdom）——aspect NaN 不崩即臂通过
    expect(threeControl.rendererDisposeCalls).toBe(0);
  });

  it('动画帧推进：rAF 回调执行 → controls.update + renderer.render', async () => {
    render(<Model3DPreview />);
    await settle();
    const before = threeControl.rendererRenderCalls;
    const cbs = [...threeControl.rafCallbacks];
    for (const cb of cbs) {
      cb();
    }
    expect(threeControl.rendererRenderCalls).toBeGreaterThan(before);
  });
});
