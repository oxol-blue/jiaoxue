import * as THREE from "three";
import type { SlotDef, SlotState } from "./types";

interface SlotVisual {
  root: THREE.Group;
  frame: THREE.LineSegments;
  fill: THREE.Mesh;
  pulseTime: number;
  errorTime: number;
  state: SlotState;
  /** 错误 X 标记 group（两个 LineSegments 交叉） */
  xGroup: THREE.Group;
  /** 错误 X 累计时长（控制淡出） */
  xTime: number;
  /** 错误 X 显示总时长 */
  xDuration: number;
  baseX: number;
  baseY: number;
  baseZ: number;
}

/** 插槽状态机 + 视觉管理（idle / hover / drag-near / installing / installed / error） */
export class SlotManager {
  private scene: THREE.Scene;
  private slots = new Map<string, SlotVisual>();
  private defs: SlotDef[];
  private pulseT = 0;

  constructor(scene: THREE.Scene, defs: SlotDef[]) {
    this.scene = scene;
    this.defs = defs;
    for (const def of defs) {
      this.slots.set(def.id, this.build(def));
    }
  }

  private build(def: SlotDef): SlotVisual {
    const root = new THREE.Group();
    root.name = `slot-${def.id}`;
    root.position.set(def.position[0], def.position[1], def.position[2]);
    root.rotation.set(def.rotation?.[0] ?? 0, def.rotation?.[1] ?? 0, def.rotation?.[2] ?? 0);
    root.userData.slotId = def.id;
    root.userData.kind = def.kind;
    root.userData.baseX = def.position[0];
    root.userData.baseY = def.position[1];
    root.userData.baseZ = def.position[2];

    const geo = new THREE.BoxGeometry(def.size[0], def.size[1], def.size[2]);
    const fill = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.06,
        depthWrite: false
      })
    );
    root.add(fill);

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.5 })
    );
    root.add(edges);

    // 错误 X 标记（两个 LineSegments 交叉）
    const xGroup = new THREE.Group();
    xGroup.name = `slotX-${def.id}`;
    const halfX = def.size[0] * 0.35;
    const halfY = def.size[1] * 0.5 + 0.06;
    const halfZ = def.size[2] * 0.35;
    const xLineMat = new THREE.LineBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0,
      depthTest: false
    });
    const x1Geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-halfX, halfY, -halfZ),
      new THREE.Vector3(halfX, halfY, halfZ)
    ]);
    const x2Geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-halfX, halfY, halfZ),
      new THREE.Vector3(halfX, halfY, -halfZ)
    ]);
    const x1 = new THREE.LineSegments(x1Geo, xLineMat.clone());
    const x2 = new THREE.LineSegments(x2Geo, xLineMat.clone());
    x1.renderOrder = 999;
    x2.renderOrder = 999;
    xGroup.add(x1);
    xGroup.add(x2);
    root.add(xGroup);

    this.scene.add(root);
    return {
      root,
      frame: edges,
      fill,
      pulseTime: 0,
      errorTime: 0,
      state: "idle",
      xGroup,
      xTime: 1.0,
      xDuration: 1.0,
      baseX: def.position[0],
      baseY: def.position[1],
      baseZ: def.position[2]
    };
  }

  setState(slotId: string, state: SlotState) {
    const v = this.slots.get(slotId);
    if (!v) return;
    v.state = state;
    v.pulseTime = 0;
    this.applyState(v);
  }

  setAllState(state: SlotState) {
    for (const id of this.slots.keys()) this.setState(id, state);
  }

  getState(slotId: string): SlotState {
    return this.slots.get(slotId)?.state ?? "idle";
  }

  getNearest(point: THREE.Vector3): { id: string; distance: number } | null {
    let best: { id: string; distance: number } | null = null;
    for (const v of this.slots.values()) {
      const d = v.root.position.distanceTo(point);
      if (!best || d < best.distance) best = { id: v.root.userData.slotId, distance: d };
    }
    return best;
  }

  getSlotPosition(slotId: string): THREE.Vector3 | null {
    return this.slots.get(slotId)?.root.position.clone() ?? null;
  }

  /** 触发错误闪烁 + X 标记 */
  triggerError(slotId: string) {
    const v = this.slots.get(slotId);
    if (!v) return;
    v.errorTime = 0;
    v.xTime = 0; // 重置 X 标记计时
  }

  /** 安装瞬间闪光（fill 0 → 0.85 → 0.22，500ms） */
  private flashes = new Map<string, { t: number; dur: number }>();
  flash(slotId: string) {
    this.flashes.set(slotId, { t: 0, dur: 0.5 });
    const v = this.slots.get(slotId);
    if (v) {
      const fillMat = v.fill.material as THREE.MeshBasicMaterial;
      const frameMat = v.frame.material as THREE.LineBasicMaterial;
      fillMat.color.setHex(0xffffff);
      frameMat.color.setHex(0xffffff);
    }
  }

  /** 每帧调用（呼吸 / 错误闪烁 / X 淡出 / 安装闪光） */
  tick(dt: number) {
    this.pulseT += dt;
    for (const v of this.slots.values()) {
      const fillMat = v.fill.material as THREE.MeshBasicMaterial;
      const frameMat = v.frame.material as THREE.LineBasicMaterial;
      // X 标记更新
      const x1 = v.xGroup.children[0] as THREE.LineSegments;
      const x2 = v.xGroup.children[1] as THREE.LineSegments;
      const xMat1 = x1.material as THREE.LineBasicMaterial;
      const xMat2 = x2.material as THREE.LineBasicMaterial;
      if (v.xTime < v.xDuration) {
        v.xTime += dt;
        const k = v.xTime / v.xDuration;
        // 0~0.15 渐入，0.15~0.85 闪烁，0.85~1 渐出
        let alpha = 0;
        if (k < 0.15) alpha = k / 0.15;
        else if (k < 0.85) alpha = 0.7 + 0.3 * Math.sin((k - 0.15) * 18);
        else alpha = (1 - k) / 0.15;
        xMat1.opacity = Math.max(0, Math.min(1, alpha));
        xMat2.opacity = xMat1.opacity;
        v.xGroup.scale.setScalar(1 + 0.15 * Math.sin(v.xTime * 14));
      } else {
        xMat1.opacity = 0;
        xMat2.opacity = 0;
      }
      // 安装瞬间闪光
      const flash = this.flashes.get(v.root.userData.slotId);
      if (flash) {
        flash.t += dt;
        const k = flash.t / flash.dur;
        if (k < 0.3) {
          // 0 → 0.85 渐入
          const e = k / 0.3;
          fillMat.opacity = 0.22 + 0.63 * e;
          frameMat.opacity = 0.6 + 0.35 * e;
        } else if (k < 1) {
          // 0.85 → 0.22 渐出
          const e = (k - 0.3) / 0.7;
          fillMat.opacity = 0.85 - 0.63 * e;
          frameMat.opacity = 0.95 - 0.73 * e;
        } else {
          // 结束：恢复为 installed 态
          this.flashes.delete(v.root.userData.slotId);
          v.state = "installed";
        }
        continue; // 安装闪光期间跳过其他状态更新
      }
      if (v.state === "drag-near") {
        const k = 0.5 + 0.5 * Math.sin(this.pulseT * 4);
        frameMat.opacity = 0.5 + k * 0.4;
        fillMat.opacity = 0.12 + k * 0.18;
      } else if (v.errorTime < 0.6) {
        v.errorTime += dt;
        const k = Math.abs(Math.sin(v.errorTime * 18));
        frameMat.color.setHex(0xef4444);
        frameMat.opacity = 0.4 + k * 0.6;
        fillMat.opacity = 0.18 + k * 0.12;
        // 抖动幅度从 ±0.05 提到 ±0.08
        v.root.position.x = v.baseX + Math.sin(v.errorTime * 36) * 0.08;
      } else {
        v.root.position.x = v.baseX;
        this.applyState(v);
      }
    }
  }

  private applyState(v: SlotVisual) {
    const frameMat = v.frame.material as THREE.LineBasicMaterial;
    const fillMat = v.fill.material as THREE.MeshBasicMaterial;
    switch (v.state) {
      case "idle":
        frameMat.color.setHex(0x94a3b8);
        frameMat.opacity = 0.4;
        frameMat.transparent = true;
        fillMat.color.setHex(0x94a3b8);
        fillMat.opacity = 0.06;
        break;
      case "hover":
        frameMat.color.setHex(0xfbbf24);
        frameMat.opacity = 0.85;
        fillMat.color.setHex(0xfbbf24);
        fillMat.opacity = 0.18;
        break;
      case "drag-near":
        frameMat.color.setHex(0xfbbf24);
        frameMat.opacity = 0.9;
        fillMat.color.setHex(0xfbbf24);
        fillMat.opacity = 0.22;
        break;
      case "installing":
        frameMat.color.setHex(0x10b981);
        frameMat.opacity = 0.95;
        fillMat.color.setHex(0x10b981);
        fillMat.opacity = 0.32;
        break;
      case "installed":
        frameMat.color.setHex(0x10b981);
        frameMat.opacity = 0.6;
        fillMat.color.setHex(0x10b981);
        fillMat.opacity = 0.22;
        break;
      case "error":
        frameMat.color.setHex(0xef4444);
        frameMat.opacity = 0.85;
        fillMat.color.setHex(0xef4444);
        fillMat.opacity = 0.22;
        break;
    }
  }

  /** 用于屏幕空间标注 */
  getWorldPosition(slotId: string): THREE.Vector3 {
    return this.slots.get(slotId)?.root.position.clone() ?? new THREE.Vector3();
  }

  dispose() {
    for (const v of this.slots.values()) {
      this.scene.remove(v.root);
      v.root.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const m = (obj as THREE.Mesh).material;
        if (m) (m as THREE.Material).dispose();
      });
    }
    this.slots.clear();
  }
}
