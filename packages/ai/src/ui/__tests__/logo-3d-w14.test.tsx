/**
 * @file logo-3d-w14.test.tsx
 * @description W14 ui 矿三批——logo-3d.tsx（71S 0% 未触面）单工厂 vi.mock
 *   全臂开采。W13 model-3d-w14 前身 model-3d-w13 已实证「three 断链单工厂
 *   四 specifier 同塌缩」可行（W12 登记「logo-3d 71S three WebGLRenderer
 *   jsdom 不可渲染」另档就此解除）：FakeWebGLRenderer 桩出真 canvas
 *   domElement（appendChild 非 Node 即崩的根因），受控 rAF 桩登记回调不
 *   自循环（jsdom 无 rAF），FakeEuler 以访问器镜像 rotation 到共享控制态
 *   （logoGroup.rotation 为写不读态——DOM 无输出面，计数观测手法同构）。
 *
 *   结构性死臂登记（不修，无注入通道）：
 *   - mount `if (!mountRef.current) return`：ref 先于 effect 装配，恒真值。
 *   - handleMouseMove `!interactive || !logoGroup` 双早退臂：listener 仅
 *     interactive=true 时注册（闭包 interactive 恒真——prop 不随 hover 重装
 *     改变）+ 闭包内 logoGroup 恒已建。
 *   - cleanup `if (animationId)` 假臂：animate() 首行同步置 id（受控 rAF
 *     自 1 递增恒真值）。
 * @author YanYuCloudCube Team <admin@0379.email>
 * @version v1.0.0
 * @created 2026-12-12
 * @updated 2026-12-12
 * @status dev
 * @license MIT
 * @copyright Copyright (c) 2026 YanYuCloudCube Team
 * @tags test, ui, three, logo-3d, stub, w14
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
    rafCallbacks: [] as Array<() => void>,
    rafId: 1,
    cancelCalls: 0,
    renderCalls: 0,
    disposeCalls: 0,
    setSizeArgs: [] as Array<[number, number]>,
    mousemoveAdds: 0,
    mousemoveRemoves: 0,
    rotX: 0,
    rotY: 0,
    sceneAddCalls: 0,
    groupAddCalls: 0,
    reset() {
      this.rafCallbacks = [];
      this.rafId = 1;
      this.cancelCalls = 0;
      this.renderCalls = 0;
      this.disposeCalls = 0;
      this.setSizeArgs = [];
      this.mousemoveAdds = 0;
      this.mousemoveRemoves = 0;
      this.rotX = 0;
      this.rotY = 0;
      this.sceneAddCalls = 0;
      this.groupAddCalls = 0;
    },
  };
});

vi.mock('three', () => {
  /* Euler 访问器镜像 rotation 到控制态——组件 rotation.y += 0.01 的写不读
   * 态经此可观测（计数观测手法：测量写不读态） */
  class FakeEuler {
    _x = 0;
    _y = 0;
    _z = 0;
    get x() {
      return this._x;
    }
    set x(v: number) {
      this._x = v;
      threeControl.rotX = v;
    }
    get y() {
      return this._y;
    }
    set y(v: number) {
      this._y = v;
      threeControl.rotY = v;
    }
    get z() {
      return this._z;
    }
    set z(v: number) {
      this._z = v;
    }
  }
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
  }
  class FakeObject3D {
    position = new FakeVector3();
    rotation = new FakeEuler();
    scale = new FakeVector3();
    children: unknown[] = [];
  }
  class FakeScene extends FakeObject3D {
    add(obj: unknown) {
      this.children.push(obj);
      threeControl.sceneAddCalls++;
    }
  }
  class FakeGroup extends FakeObject3D {
    add(obj: unknown) {
      this.children.push(obj);
      threeControl.groupAddCalls++;
    }
  }
  class FakeMesh extends FakeObject3D {}
  class FakeBoxGeometry {
    w: number;
    h: number;
    d: number;
    constructor(w = 1, h = 1, d = 1) {
      this.w = w;
      this.h = h;
      this.d = d;
    }
  }
  class FakeMeshPhongMaterial {
    color: number;
    transparent: boolean;
    opacity: number;
    shininess: number;
    constructor(params: { color?: number; transparent?: boolean; opacity?: number; shininess?: number } = {}) {
      this.color = params.color ?? 0xffffff;
      this.transparent = params.transparent ?? false;
      this.opacity = params.opacity ?? 1;
      this.shininess = params.shininess ?? 0;
    }
  }
  class FakeLight extends FakeObject3D {}
  const canvas = document.createElement('canvas');
  /* mousemove listener 计数（组件直挂原生 canvas——经实例覆写插桩；
   * remove 走原生育保持真实摘挂语义） */
  const nativeAdd = canvas.addEventListener.bind(canvas);
  const nativeRemove = canvas.removeEventListener.bind(canvas);
  (canvas as unknown as { addEventListener: (...a: unknown[]) => void }).addEventListener = (
    type: unknown,
    listener: unknown,
    opts?: unknown,
  ) => {
    if (type === 'mousemove') threeControl.mousemoveAdds++;
    return nativeAdd(type as string, listener as EventListener, opts as AddEventListenerOptions);
  };
  (canvas as unknown as { removeEventListener: (...a: unknown[]) => void }).removeEventListener = (
    type: unknown,
    listener: unknown,
    opts?: unknown,
  ) => {
    if (type === 'mousemove') threeControl.mousemoveRemoves++;
    return nativeRemove(type as string, listener as EventListener, opts as EventListenerOptions);
  };
  class FakeWebGLRenderer {
    domElement = canvas;
    constructor(_params?: { alpha?: boolean; antialias?: boolean }) {}
    setSize(w: number, h: number) {
      threeControl.setSizeArgs.push([w, h]);
    }
    setClearColor(_c: number, _a: number) {}
    render() {
      threeControl.renderCalls++;
    }
    dispose() {
      threeControl.disposeCalls++;
    }
  }
  return {
    Scene: FakeScene,
    Group: FakeGroup,
    PerspectiveCamera: FakeObject3D,
    WebGLRenderer: FakeWebGLRenderer,
    AmbientLight: FakeLight,
    PointLight: FakeLight,
    BoxGeometry: FakeBoxGeometry,
    MeshPhongMaterial: FakeMeshPhongMaterial,
    Mesh: FakeMesh,
  };
});

import { Logo3D } from '../logo-3d';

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
  window.cancelAnimationFrame = (() => {
    threeControl.cancelCalls++;
    return undefined as unknown as number;
  }) as typeof window.cancelAnimationFrame;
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

/** 手动驱动 n 帧动画（受控 rAF 回调不自循环——splice 后逐帧调用） */
async function driveFrames(n: number) {
  await act(async () => {
    for (let i = 0; i < n; i++) {
      const cbs = threeControl.rafCallbacks.splice(0);
      if (cbs.length === 0) break;
      cbs.forEach((cb) => cb());
    }
  });
  await settle(10);
}

describe('W14 Logo3D 全臂（three 单工厂断链桩——W13 model-3d 手法复用）', () => {
  it('默认挂载链：场景装配（scene+group+五 cube+三灯）+ canvas 落位 + setSize(size,size) + animate 直调即渲染 + 卸载四件清理', async () => {
    const { container, unmount } = render(<Logo3D />);
    await settle();
    // 渲染器 canvas 已 appendChild（真 Node——原虚拟桩此处即崩）
    expect(container.querySelector('canvas')).not.toBeNull();
    // setSize(size,size) 默认 200
    expect(threeControl.setSizeArgs).toEqual([[200, 200]]);
    // 场景装配：scene.add（logoGroup + ambientLight + pointLight ×2 = 4）+ group.add（5 cube）
    expect(threeControl.sceneAddCalls).toBe(4);
    expect(threeControl.groupAddCalls).toBe(5);
    // animate() effect 末直调——首行注册 rAF + 同步 render（挂载即 1 帧）
    expect(threeControl.rafCallbacks.length).toBe(1);
    expect(threeControl.renderCalls).toBe(1);
    expect(threeControl.mousemoveAdds).toBe(1);
    // 驱动 4 帧：autoRotate && !isHovered 臂 rotation.y += 0.01 / rotation.x += 0.005
    await driveFrames(4);
    expect(threeControl.renderCalls).toBe(5);
    expect(threeControl.rotY).toBeCloseTo(0.05, 5);
    expect(threeControl.rotX).toBeCloseTo(0.025, 5);
    // 卸载清理：cancelAnimationFrame + removeEventListener + removeChild + renderer.dispose
    unmount();
    await settle();
    expect(threeControl.disposeCalls).toBe(1);
    expect(threeControl.cancelCalls).toBe(1);
    expect(threeControl.mousemoveRemoves).toBe(1);
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('hover 双态链：pointerEnter → isHovered true → effect 重装（dispose+1 + listener 重挂）→ animate hover 臂（+0.02/+0.01）→ pointerLeave 复位', async () => {
    const { container, unmount } = render(<Logo3D />);
    await settle();
    const wrap = container.firstElementChild as HTMLElement;
    expect(wrap).not.toBeNull();
    // hover 前 autoRotate 臂基线（1 直调帧 + 1 驱动帧 → rotY=0.02）
    await driveFrames(1);
    expect(threeControl.rotY).toBeCloseTo(0.02, 5);
    // pointerEnter → setIsHovered(true) → effect deps 变 → 旧场景清 + 新场景装
    // （framer-motion whileHover 内部 rAF 帧循环与 React 批处理混流——精确帧
    // 计数不可锚定，效果断言一律不等式：臂执行即锁）
    fireEvent.pointerEnter(wrap);
    await settle();
    expect(threeControl.disposeCalls).toBeGreaterThanOrEqual(1);
    expect(threeControl.mousemoveAdds).toBeGreaterThanOrEqual(2);
    // isHovered 臂：rotation.y += 0.02 / rotation.x += 0.01（快于 autoRotate 0.01 步频）
    await driveFrames(2);
    expect(threeControl.renderCalls).toBeGreaterThan(4);
    expect(threeControl.rotY).toBeGreaterThan(0.03);
    // pointerLeave → 复位（再重装）
    fireEvent.pointerLeave(wrap);
    await settle();
    expect(threeControl.disposeCalls).toBeGreaterThanOrEqual(2);
    expect(threeControl.mousemoveAdds).toBeGreaterThanOrEqual(3);
    unmount();
    await settle();
  });

  it('mousemove 交互链：canvas pointer 定位 → logoGroup rotation 双轴写入（interactive 默认真）', async () => {
    const { container, unmount } = render(<Logo3D />);
    await settle();
    expect(threeControl.mousemoveAdds).toBe(1);
    const canvasEl = container.querySelector('canvas') as HTMLCanvasElement;
    // jsdom getBoundingClientRect 恒零矩形——x=(120-0)/0*2-1 → ±Infinity 不崩（臂执行即锁）
    fireEvent.mouseMove(canvasEl, { clientX: 120, clientY: 80 });
    await settle();
    expect(threeControl.rotY).not.toBe(0);
    fireEvent.mouseMove(canvasEl, { clientX: -40, clientY: 200 });
    await settle();
    unmount();
    await settle();
    expect(threeControl.mousemoveRemoves).toBe(1);
  });

  it('autoRotate=false + interactive=false：autoRotate 假臂（静止）+ listener 缺席 + cleanup remove 跳过臂', async () => {
    const { container, unmount } = render(<Logo3D autoRotate={false} interactive={false} />);
    await settle();
    // interactive=false → mousemove listener 不注册
    expect(threeControl.mousemoveAdds).toBe(0);
    await driveFrames(2);
    // autoRotate=false 且未 hover → 两旋转臂均跳过（rotation 恒 0）
    expect(threeControl.rotY).toBe(0);
    expect(threeControl.rotX).toBe(0);
    expect(threeControl.renderCalls).toBe(3); // 直调 1 + 驱动 2
    // 卸载：removeEventListener 跳过臂（interactive false）
    unmount();
    await settle();
    expect(threeControl.disposeCalls).toBe(1);
    expect(threeControl.mousemoveRemoves).toBe(0);
    expect(threeControl.cancelCalls).toBe(1);
  });

  it('size prop 传导：size={333} → renderer.setSize(333,333)', async () => {
    const { container, unmount } = render(<Logo3D size={333} />);
    await settle();
    expect(container.querySelector('canvas')).not.toBeNull();
    expect(threeControl.setSizeArgs).toEqual([[333, 333]]);
    unmount();
    await settle();
    expect(threeControl.disposeCalls).toBe(1);
  });
});
