// ============================================================
// YYC³ · @yyc3/ai 批次③ W19 · ui 矿余——model-3d-preview 残 7S
// （W13 全臂 143/150S 维持，余面 = handleResize 体 116-123 + resize
//   监听登记/卸载——W19 补采：window resize 事件派发 + setSize 实参
//   + clientWidth/clientHeight 读取 + 卸载链 removeEventListener）
// 手法：W13 three 假件仿制（未安装包虚拟桩单 mock 承接）+
//   setSize 实参记录 + mountRef 客户端宽高 stub + resize 派发
// ============================================================
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act } from '@testing-library/react';
import React from 'react';

const threeControl = vi.hoisted(() => ({
  setSizeCalls: [] as Array<[number, number]>,
  rendererDisposeCalls: 0,
  controlsDisposeCalls: 0,
  rafCallbacks: [] as Array<() => void>,
  reset() {
    this.setSizeCalls = [];
    this.rendererDisposeCalls = 0;
    this.controlsDisposeCalls = 0;
    this.rafCallbacks = [];
  },
}));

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
    constructor(params: { color?: number } = {}) {
      this.color = params.color ?? 0xffffff;
      this.side = params.side ?? 0;
    }
  }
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
    setSize(w: number, h: number) {
      threeControl.setSizeCalls.push([w, h]);
    }
    render() {}
    dispose() {
      threeControl.rendererDisposeCalls++;
    }
  }
  class FakeLoadingManager {
    onError: ((url: string) => void) | null = null;
  }
  class FakeGLTFLoader {
    constructor(_manager?: FakeLoadingManager) {}
    load(_url: string, onLoad?: (gltf: unknown) => void) {
      onLoad?.({ scene: new FakeMesh() });
    }
  }
  class FakeOBJLoader {
    constructor(_manager?: FakeLoadingManager) {}
    load(_url: string, onLoad?: (obj: unknown) => void) {
      onLoad?.(new FakeMesh());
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
    Box3: class {
      size = new FakeVector3();
      center = new FakeVector3();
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
  threeControl.reset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('W19 Model3DPreview resize 臂补采', () => {
  it('window resize 派发 → handleResize 体：clientWidth/Height 读取 + updateProjectionMatrix + setSize 实参透传', async () => {
    const { container, unmount } = render(<Model3DPreview />);
    const mount = container.firstElementChild?.firstElementChild as HTMLElement;
    expect(mount).toBeTruthy();
    // mountRef 容器客户端宽高 stub（jsdom 恒 0 → 钉定非零实参验证透传）
    Object.defineProperty(mount, 'clientWidth', { configurable: true, value: 640 });
    Object.defineProperty(mount, 'clientHeight', { configurable: true, value: 480 });
    // 初始 setSize(400,400) 已登记；派发 resize → handleResize 体真臂
    await act(async () => {
      window.dispatchEvent(new window.Event('resize'));
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(threeControl.setSizeCalls.length).toBeGreaterThanOrEqual(2);
    expect(threeControl.setSizeCalls[threeControl.setSizeCalls.length - 1]).toEqual([640, 480]);
    unmount();
  });

  it('卸载链：resize 监听摘除（再派发不触 setSize）+ renderer/controls dispose', async () => {
    const { unmount } = render(<Model3DPreview />);
    const callsBefore = threeControl.setSizeCalls.length;
    unmount();
    expect(threeControl.rendererDisposeCalls).toBe(1);
    expect(threeControl.controlsDisposeCalls).toBe(1);
    await act(async () => {
      window.dispatchEvent(new window.Event('resize'));
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(threeControl.setSizeCalls.length).toBe(callsBefore);
  });
});
