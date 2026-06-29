import { onBeforeUnmount, ref, watch, type Ref } from "vue";
import * as THREE from "three";
import { PartFactory, buildCase, buildMotherboard, DEFAULT_SLOTS } from "./PartFactory";
import { SlotManager } from "./SlotManager";
import { ThreeRenderer } from "./ThreeRenderer";
import type { PartDef, SlotState } from "./types";

export interface UseThreeSceneOptions {
  parts: Ref<PartDef[]>;
  installed: Ref<Record<string, string>>;
  highlightedSlot: Ref<string | null>;
  /** 当前在拖拽的部件（用于控制哪些插槽高亮） */
  activeDragPart: Ref<PartDef | null>;
  /** 通关启动 bloom */
  completed: Ref<boolean>;
  /** 引导模式：开启时显示 targetPillar */
  tutorialMode: Ref<boolean>;
  /** 当前引导步骤（PartKind） */
  currentStep: Ref<import("./types").PartKind>;
  /** 入场动画完成回调（用于通知外层可以开始接收 drag 输入） */
  onEntranceDone?: () => void;
}

type Phase = "hover" | "settling" | "latch" | "done";

interface PartState {
  ghost: boolean;
  target: THREE.Vector3;
  targetRot: THREE.Euler;
  time: number;
  phase: Phase;
  phaseStart: number;
  phaseTime: number;
  baseScale: number;
}

interface FlightState {
  mesh: THREE.Group;
  startTime: number;
  duration: number;
  startPos: THREE.Vector3;
  peakPos: THREE.Vector3;
  endPos: THREE.Vector3;
}

/** 封装 Three 场景的 Vue composable */
export function useThreeScene(host: Ref<HTMLElement | null>, opts: UseThreeSceneOptions) {
  const renderer = ref<ThreeRenderer | null>(null);
  const slotManager = ref<SlotManager | null>(null);
  const partFactory = new PartFactory();

  const partMeshes = new Map<string, THREE.Group>();
  const partStates = new Map<string, PartState>();
  // 风扇旋转的全局列表（动态扩容）— ARGB 灯条已彻底关停，不再收集
  const spinGroups = new Set<THREE.Group>();
  // 主板 Debug LED 列表（按 name 分组）
  const debugLeds = new Map<string, THREE.Mesh>();
  // 飞回动画列表
  const flybacks = new Map<string, FlightState>();
  // 磁吸辅助线（从 ghost 到正确插槽）
  let magnetLine: THREE.Line | null = null;
  let magnetLineMat: THREE.LineDashedMaterial | null = null;
  // 引导光柱（当前目标插槽上方半透明青蓝柱）
  let targetPillar: THREE.Mesh | null = null;
  let targetPillarMat: THREE.MeshBasicMaterial | null = null;
  // 引导虚线（拖拽时从 ghost 指向 currentStep 插槽）
  let guideLine: THREE.Line | null = null;
  let guideLineMat: THREE.LineDashedMaterial | null = null;
  // 镜头自旋
  let cinematicSpinT = -1; // -1 表示未启动
  let cinematicSpinStart = 0;
  const CINEMATIC_DURATION = 6.0; // 6s 一周
  // 装机中环境光推进
  let currentEnvIntensity = 0.85;
  let targetEnvIntensity = 0.85;

  function collectSpecial(root: THREE.Object3D) {
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      // ARGB 灯条已彻底关停，不再收集 argbMeshes
      if (obj.userData?.spin) spinGroups.add(obj as THREE.Group);
      if (m.isMesh && m.userData.debugLed) debugLeds.set(m.userData.debugLed, m);
    });
  }

  /** 给部件 group 收集 latch 子 group，存入 userData.__latchList */
  function collectLatchList(grp: THREE.Group) {
    const list: THREE.Group[] = [];
    grp.traverse((obj) => {
      if (obj.userData?.latchKind) list.push(obj as THREE.Group);
    });
    grp.userData.__latchList = list;
    return list;
  }

  function buildSlotState(): PartState {
    return {
      ghost: false,
      target: new THREE.Vector3(),
      targetRot: new THREE.Euler(),
      time: 0,
      phase: "hover",
      phaseStart: 0,
      phaseTime: 0,
      baseScale: 1
    };
  }

  function init() {
    if (!host.value) return;
    const tr = new ThreeRenderer(host.value, { lowQuality: isLowEnd() });
    renderer.value = tr;

    // 插槽：使用 DEFAULT_SLOTS（CPU/Memory/Storage/GPU/PSU 固定坐标）
    slotManager.value = new SlotManager(tr.scene, DEFAULT_SLOTS);

    // 主板 + 机箱
    const mb = buildMotherboard();
    tr.scene.add(mb);
    const cs = buildCase();
    tr.scene.add(cs);

    // 入场动画（缩放 + 摄像机推近，结束后必须释放 OrbitControls 接管）
    mb.scale.set(0.8, 0.8, 0.8);
    let entranceT = 0;
    const camStart = { x: 9, y: 10, z: 13 };
    const camEnd = { x: 5, y: 7, z: 8 };
    tr.camera.position.set(camStart.x, camStart.y, camStart.z);
    // 入场期间禁用 controls，避免动画与 OrbitControls 互相覆盖
    tr.controls.enabled = false;
    const entrance = (dt: number) => {
      entranceT = Math.min(entranceT + dt, 1);
      const k = 1 - Math.pow(1 - entranceT, 3);
      mb.scale.set(0.8 + 0.2 * k, 0.8 + 0.2 * k, 0.8 + 0.2 * k);
      tr.camera.position.set(
        camStart.x + (camEnd.x - camStart.x) * k,
        camStart.y + (camEnd.y - camStart.y) * k,
        camStart.z + (camEnd.z - camStart.z) * k
      );
      tr.camera.lookAt(0, 0, 0);
      if (entranceT >= 1) {
        // 把当前位置同步给 OrbitControls，再交还控制权
        tr.controls.target.set(0, 0, 0);
        tr.controls.update();
        tr.controls.enabled = true;
        tr.removeUpdater(entrance);
        opts.onEntranceDone?.();
      }
    };
    tr.addUpdater(entrance);

    // 主板材质引用（用于通关 emissive）
    const pcb = mb.children[0] as THREE.Mesh;
    const baseEmissive = (pcb.material as THREE.MeshPhysicalMaterial).emissive?.clone() ?? new THREE.Color(0x000000);
    let completionT = 0;
    let ledTimelineStart = -1;

    // 扫描主板 + 机箱的 ARGB / 旋转单元 / Debug LED
    collectSpecial(mb);
    collectSpecial(cs);

    // ARGB 调色板 / 流光频率已彻底关停（用户明确要求无光污染）
    // 仅保留 spinGroups（风扇旋转）和 debugLeds（Debug LED 启动序列作为'开机'反馈）

    // 插槽 tick + 部件插值 + 通关 emissive 渐入 + 风扇旋转 + LED 序列 + 飞回动画
    tr.addUpdater((dt) => {
      const t = performance.now();

      // 装机中环境光推进：installedCount 0→5，环境光 0.85→1.15
      const installedNum = Object.keys(opts.installed.value).length;
      targetEnvIntensity = 0.85 + installedNum * 0.06;
      currentEnvIntensity += (targetEnvIntensity - currentEnvIntensity) * Math.min(1, dt * 4);
      tr.setEnvironmentIntensity(currentEnvIntensity);

      // 镜头自旋（通关时启动）
      if (cinematicSpinT >= 0) {
        const elapsed = (t - cinematicSpinStart) / 1000;
        const k = Math.min(1, elapsed / CINEMATIC_DURATION);
        const r = renderer.value ? Math.sqrt(
          Math.pow(renderer.value.camera.position.x, 2) +
          Math.pow(renderer.value.camera.position.z, 2)
        ) : 8;
        const angle = k * Math.PI * 2;
        if (renderer.value) {
          renderer.value.camera.position.x = r * Math.cos(angle);
          renderer.value.camera.position.z = r * Math.sin(angle);
          renderer.value.camera.lookAt(0, 0, 0);
        }
        if (k >= 1) {
          cinematicSpinT = -1;
          if (renderer.value) {
            renderer.value.controls.target.set(0, 0, 0);
            renderer.value.controls.update();
            renderer.value.controls.enabled = true;
          }
        }
      }

      slotManager.value?.tick(dt);

      // 部件 phase 状态机 + 插值
      for (const [id, mesh] of partMeshes.entries()) {
        const st = partStates.get(id);
        if (!st) continue;
        st.time += dt;
        st.phaseTime += dt;

        if (st.phase === "hover") {
          // 0.3s 悬停：y = slotPos.y + 0.4, scale = 1.15
          const k = Math.min(1, st.phaseTime / 0.3);
          mesh.position.x = st.target.x;
          mesh.position.z = st.target.z;
          mesh.position.y = st.target.y + 0.4 * (1 - k);
          mesh.scale.setScalar(1 + 0.15 * (1 - k));
          if (k >= 1) {
            st.phase = "settling";
            st.phaseStart = st.time;
            st.phaseTime = 0;
          }
        } else if (st.phase === "settling") {
          // 0.5s 落入：y = slotPos.y, scale = 1.0 with overshoot
          const k = Math.min(1, st.phaseTime / 0.5);
          const ease = 1 - Math.pow(1 - k, 3);
          const overshoot = 1 + 0.05 * Math.sin(k * Math.PI);
          mesh.position.x = st.target.x;
          mesh.position.z = st.target.z;
          mesh.position.y = st.target.y + 0.4 * (1 - ease);
          mesh.scale.setScalar(overshoot);
          if (k >= 1) {
            st.phase = "latch";
            st.phaseStart = st.time;
            st.phaseTime = 0;
            st.baseScale = 1;
          }
        } else if (st.phase === "latch") {
          // 卡扣动画（按部件 latch 列表逐个插值）
          const latchList = (mesh.userData as { __latchList?: THREE.Group[] }).__latchList ?? [];
          for (const g of latchList) {
            const ud = g.userData;
            const delay = ud.latchDelay ?? 0;
            const localT = Math.max(0, Math.min(1, (st.phaseTime - delay) / (ud.latchDuration ?? 0.4)));
            const localEase = 1 - Math.pow(1 - localT, 3);
            const from = ud.latchFrom?.rotation ?? {};
            const to = ud.latchTo?.rotation ?? {};
            for (const axis of ["x", "y", "z"] as const) {
              if (to[axis] !== undefined) {
                const f = from[axis] ?? 0;
                (g.rotation as unknown as Record<string, number>)[axis] = f + (to[axis] - f) * localEase;
              }
            }
          }
          // 整体位置微调：稳定在 slot
          mesh.position.lerp(st.target, Math.min(1, dt * 12));
          mesh.scale.setScalar(1);
          if (st.phaseTime >= 0.6) {
            st.phase = "done";
            st.phaseStart = st.time;
            st.phaseTime = 0;
          }
        } else {
          // done：标准 lerp
          mesh.position.lerp(st.target, Math.min(1, dt * 6));
          mesh.quaternion.slerp(new THREE.Quaternion().setFromEuler(st.targetRot), Math.min(1, dt * 6));
          mesh.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 6));
        }
      }

      // 飞回动画
      for (const [pid, fs] of Array.from(flybacks.entries())) {
        const k = Math.min(1, (t - fs.startTime) / (fs.duration * 1000));
        // bezier: start → mid (raised 0.8) → end
        const midY = Math.max(fs.startPos.y, fs.endPos.y) + 0.8;
        const m1x = fs.startPos.x + (fs.peakPos.x - fs.startPos.x) * 0.5;
        const m1y = fs.startPos.y + (midY - fs.startPos.y) * 0.5;
        const m1z = fs.startPos.z;
        const m2x = fs.peakPos.x + (fs.endPos.x - fs.peakPos.x) * 0.5;
        const m2y = midY + (fs.endPos.y - midY) * 0.5;
        const m2z = fs.peakPos.z + (fs.endPos.z - fs.peakPos.z) * 0.5;
        if (k < 0.5) {
          const t2 = k * 2;
          fs.mesh.position.set(
            (1 - t2) * (1 - t2) * fs.startPos.x + 2 * (1 - t2) * t2 * m1x + t2 * t2 * m2x,
            (1 - t2) * (1 - t2) * fs.startPos.y + 2 * (1 - t2) * t2 * m1y + t2 * t2 * m2y,
            (1 - t2) * (1 - t2) * fs.startPos.z + 2 * (1 - t2) * t2 * m1z + t2 * t2 * m2z
          );
        } else {
          const t2 = (k - 0.5) * 2;
          fs.mesh.position.set(
            (1 - t2) * (1 - t2) * m2x + 2 * (1 - t2) * t2 * m1x + t2 * t2 * fs.endPos.x,
            (1 - t2) * (1 - t2) * m2y + 2 * (1 - t2) * t2 * m1y + t2 * t2 * fs.endPos.y,
            (1 - t2) * (1 - t2) * m2z + 2 * (1 - t2) * t2 * m1z + t2 * t2 * fs.endPos.z
          );
        }
        // 渐缩 + 渐隐
        const s = 1 - 0.6 * k;
        fs.mesh.scale.setScalar(s);
        fs.mesh.traverse((o) => {
          const mm = o as THREE.Mesh;
          if (mm.isMesh && mm.material) {
            const mat = mm.material as THREE.MeshPhysicalMaterial;
            if (mat.transparent) {
              mat.opacity = 0.55 * (1 - k);
            }
          }
        });
        if (k >= 1) {
          // 飞回结束：移除
          if (renderer.value) {
            renderer.value.scene.remove(fs.mesh);
            fs.mesh.traverse((o) => {
              const mm = o as THREE.Mesh;
              if (mm.geometry) mm.geometry.dispose();
              const mat = mm.material;
              if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
              else if (mat) (mat as THREE.Material).dispose();
            });
          }
          flybacks.delete(pid);
        }
      }

      // ARGB 流光已彻底关停（用户明确要求无光污染）
      // 风扇旋转（PSU 反向）— 保留机械动感
      for (const g of spinGroups) {
        const axis = (g.userData.spinAxis as "x" | "y" | "z" | undefined) ?? "z";
        const speed = 1.4;
        const sign = g.userData.spinReverse ? -1 : 1;
        g.rotation[axis] += dt * speed * sign;
      }
      // 通关主板柔光（已彻底关停 PCB emissive，仅保留 Debug LED 作为'开机'反馈）
      if (opts.completed.value && pcb.material) {
        completionT = Math.min(completionT + dt, 1);
        if (ledTimelineStart < 0) {
          ledTimelineStart = t;
        }
        const mat = pcb.material as THREE.MeshPhysicalMaterial;
        // PCB emissive 完全关停
        mat.emissive = new THREE.Color(0x000000);
        mat.emissiveIntensity = 0;

        // Debug LED 启动序列（保留 4 颗 LED 的'开机'反馈，但强度降低至 0.2-0.3 区间）
        const ledTimings: Array<{ name: string; delay: number; color: number; duration: number; final?: number }> = [
          { name: "cpu", delay: 400, color: 0xef4444, duration: 300, final: 0.06 },
          { name: "dram", delay: 800, color: 0xef4444, duration: 300, final: 0.06 },
          { name: "vga", delay: 1200, color: 0xef4444, duration: 300, final: 0.06 },
          { name: "boot", delay: 1600, color: 0x10b981, duration: 400 }
        ];
        const elapsed = t - ledTimelineStart;
        for (const lt of ledTimings) {
          const led = debugLeds.get(lt.name);
          if (!led) continue;
          const ledMat = led.material as THREE.MeshPhysicalMaterial;
          if (elapsed < lt.delay) {
            ledMat.emissive = new THREE.Color(0x000000);
            ledMat.emissiveIntensity = 0;
          } else if (elapsed < lt.delay + lt.duration) {
            const k = (elapsed - lt.delay) / lt.duration;
            ledMat.emissive = new THREE.Color(lt.color);
            ledMat.emissiveIntensity = 0.2 * k;
          } else if (lt.name === "boot") {
            const breath = 0.7 + 0.3 * Math.sin(performance.now() * 0.003);
            ledMat.emissive = new THREE.Color(lt.color);
            ledMat.emissiveIntensity = 0.3 * breath;
          } else {
            // 前 3 颗红色 LED 渐暗至 0.06
            ledMat.emissive = new THREE.Color(lt.color);
            ledMat.emissiveIntensity = (lt.final ?? 0.06);
          }
        }
      } else if (pcb.material) {
        completionT = 0;
        ledTimelineStart = -1;
        const mat = pcb.material as THREE.MeshPhysicalMaterial;
        mat.emissive = baseEmissive;
        mat.emissiveIntensity = 0;
        // 重置 LED
        for (const led of debugLeds.values()) {
          const mm = led.material as THREE.MeshPhysicalMaterial;
          mm.emissive = new THREE.Color(0x000000);
          mm.emissiveIntensity = 0;
        }
      }

      // 引导光柱呼吸动画（引导模式 + 有 currentStep 时）
      if (targetPillar && targetPillarMat) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 0.003);
        targetPillarMat.opacity = 0.12 + 0.1 * pulse;
        targetPillar.rotation.y = t * 0.0006;
      }
    });
  }

  /** 引导光柱：构建 / 重建（监听 currentStep 变化时调用） */
  function rebuildTargetPillar() {
    if (!renderer.value) return;
    disposeTargetPillar();
    if (!opts.tutorialMode.value) return;
    if (opts.completed.value) return;
    const slot = DEFAULT_SLOTS.find((s) => s.kind === opts.currentStep.value);
    if (!slot) return;
    const pillarGeo = new THREE.CylinderGeometry(0.55, 0.55, 4.5, 24, 1, true);
    targetPillarMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    targetPillar = new THREE.Mesh(pillarGeo, targetPillarMat);
    targetPillar.position.set(slot.position[0], slot.position[1] + 2.0, slot.position[2]);
    targetPillar.renderOrder = 998;
    renderer.value.scene.add(targetPillar);
  }

  function disposeTargetPillar() {
    if (targetPillar && renderer.value) {
      renderer.value.scene.remove(targetPillar);
      targetPillar.geometry.dispose();
      targetPillarMat?.dispose();
      targetPillar = null;
      targetPillarMat = null;
    }
  }

  /** 引导虚线：拖拽时显示从 ghost 到 currentStep 插槽 */
  function updateGuideLine(fromPoint: THREE.Vector3 | null) {
    if (!renderer.value) return;
    if (!fromPoint || !opts.tutorialMode.value || opts.completed.value) {
      disposeGuideLine();
      return;
    }
    const slot = DEFAULT_SLOTS.find((s) => s.kind === opts.currentStep.value);
    if (!slot) {
      disposeGuideLine();
      return;
    }
    const toPoint = new THREE.Vector3(slot.position[0], slot.position[1], slot.position[2]);
    if (!guideLine) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints([fromPoint, toPoint]);
      guideLineMat = new THREE.LineDashedMaterial({
        color: 0x10b981,
        dashSize: 0.12,
        gapSize: 0.08,
        transparent: true,
        opacity: 0.6,
        depthTest: false
      });
      guideLine = new THREE.Line(lineGeo, guideLineMat);
      guideLine.renderOrder = 997;
      renderer.value.scene.add(guideLine);
    } else {
      const geo = guideLine.geometry as THREE.BufferGeometry;
      const pos = geo.attributes.position as THREE.BufferAttribute;
      pos.setXYZ(0, fromPoint.x, fromPoint.y, fromPoint.z);
      pos.setXYZ(1, toPoint.x, toPoint.y, toPoint.z);
      pos.needsUpdate = true;
      guideLine.computeLineDistances();
    }
  }

  function disposeGuideLine() {
    if (guideLine && renderer.value) {
      renderer.value.scene.remove(guideLine);
      guideLine.geometry.dispose();
      guideLineMat?.dispose();
      guideLine = null;
      guideLineMat = null;
    }
  }

  function rebuildSlots() {
    const r = renderer.value;
    if (!r || !slotManager.value) return;
    slotManager.value.dispose();
    slotManager.value = new SlotManager(r.scene as unknown as THREE.Scene, DEFAULT_SLOTS);
  }

  function setSlotState(id: string, state: SlotState) {
    slotManager.value?.setState(id, state);
  }

  function getNearestSlot(point: THREE.Vector3) {
    return slotManager.value?.getNearest(point) ?? null;
  }
  function getSlotPosition(id: string) {
    return slotManager.value?.getSlotPosition(id) ?? null;
  }

  function getSlotScreenPos(id: string, w: number, h: number): { x: number; y: number } | null {
    if (!renderer.value) return null;
    const pos = slotManager.value?.getWorldPosition(id);
    if (!pos) return null;
    const v = pos.clone().project(renderer.value.camera);
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h
    };
  }

  /**
   * 构建拖拽 ghost（用真实部件 3D 模型 + 半透明青蓝覆盖）
   */
  function buildGhost(def: PartDef): THREE.Group {
    const grp = partFactory.buildProcedural(def);
    grp.name = `ghost-${def.id}`;
    grp.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = false;
        m.receiveShadow = false;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mm) => {
          const mat = mm as THREE.MeshPhysicalMaterial;
          mat.transparent = true;
          mat.opacity = 0.55;
          mat.depthWrite = false;
          mat.emissive = new THREE.Color(0x06b6d4);
          mat.emissiveIntensity = 0.4;
        });
      }
    });
    // 整体放大 1.05 增加视觉张力
    grp.scale.setScalar(1.05);
    return grp;
  }

  /**
   * 错误放置：部件从落点沿抛物线飞回部件面板
   */
  function flyBackToCatalog(partId: string, fromPoint: THREE.Vector3) {
    if (!renderer.value) return;
    const part = opts.parts.value.find((p) => p.id === partId);
    if (!part) return;
    const ghost = buildGhost(part);
    ghost.position.copy(fromPoint);
    ghost.position.y += 0.4;
    renderer.value.scene.add(ghost);
    const startPos = ghost.position.clone();
    // 终点：场景外稍下方（屏幕底部方向）
    const endPos = new THREE.Vector3(fromPoint.x, -1.5, fromPoint.z + 3);
    const peakPos = new THREE.Vector3(
      (startPos.x + endPos.x) * 0.5,
      Math.max(startPos.y, endPos.y) + 1.2,
      (startPos.z + endPos.z) * 0.5
    );
    flybacks.set(partId, {
      mesh: ghost,
      startTime: performance.now(),
      duration: 0.5,
      startPos,
      peakPos,
      endPos
    });
  }

  function placePartOnSlot(partId: string, slotId: string) {
    if (!renderer.value) return;
    const part = opts.parts.value.find((p) => p.id === partId);
    const slotPos = slotManager.value?.getSlotPosition(slotId);
    if (!part || !slotPos) return;

    const offset = computeAttachOffset(part);
    if (partMeshes.has(partId)) {
      const m = partMeshes.get(partId)!;
      const st = partStates.get(partId)!;
      st.ghost = false;
      st.target.set(slotPos.x + offset[0], slotPos.y + offset[1], slotPos.z + offset[2]);
      st.targetRot.set(0, 0, 0);
      // 重置到 hover 阶段，重新播放动画
      st.phase = "hover";
      st.phaseStart = st.time;
      st.phaseTime = 0;
    } else {
      const grp = partFactory.buildProcedural(part);
      grp.position.set(slotPos.x + offset[0], slotPos.y + offset[1] + 0.6, slotPos.z + offset[2]);
      renderer.value.scene.add(grp);
      partMeshes.set(partId, grp);
      // 收集 part 内部的 ARGB / 旋转单元
      collectSpecial(grp);
      // 收集 latch 子 group（存入 mesh.userData）
      collectLatchList(grp);
      const st = buildSlotState();
      st.target.set(slotPos.x + offset[0], slotPos.y + offset[1], slotPos.z + offset[2]);
      st.targetRot.set(0, 0, 0);
      st.phase = "hover";
      st.phaseTime = 0;
      st.baseScale = 1;
      partStates.set(partId, st);
    }
    // 更新插槽状态
    setSlotState(slotId, "installed");
  }

  function removePart(partId: string) {
    const grp = partMeshes.get(partId);
    if (grp && renderer.value) {
      renderer.value.scene.remove(grp);
      grp.traverse((o) => {
        if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
        const m = (o as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
        else if (m) (m as THREE.Material).dispose();
      });
      partMeshes.delete(partId);
      partStates.delete(partId);
    }
  }

  function resetScene() {
    for (const id of Array.from(partMeshes.keys())) removePart(id);
    // 清理飞回
    for (const [pid, fs] of Array.from(flybacks.entries())) {
      if (renderer.value) renderer.value.scene.remove(fs.mesh);
      flybacks.delete(pid);
    }
    for (const slot of ["cpu", "memory", "storage", "gpu", "psu"]) setSlotState(slot, "idle");
  }

  function setHighlight(slotId: string | null) {
    if (!slotManager.value) return;
    // 清除所有非 installed 状态
    for (const slot of ["cpu", "memory", "storage", "gpu", "psu"]) {
      const state = slotManager.value.getState(slot);
      if (state !== "installed") slotManager.value.setState(slot, "idle");
    }
    if (slotId) slotManager.value.setState(slotId, "hover");
  }

  function triggerErrorShake(slotId: string) {
    slotManager.value?.triggerError(slotId);
    slotManager.value?.setState(slotId, "error");
    setTimeout(() => {
      const cur = slotManager.value?.getState(slotId);
      if (cur === "error") slotManager.value?.setState(slotId, "idle");
    }, 700);
  }

  function setView(name: string, duration = 600) {
    renderer.value?.setView(name, duration);
  }

  /** 启动镜头自旋（通关调用） */
  function startCinematicSpin() {
    if (cinematicSpinT >= 0) return;
    cinematicSpinT = 0;
    cinematicSpinStart = performance.now();
    if (renderer.value) {
      renderer.value.controls.enabled = false;
    }
  }

  /** 更新磁吸辅助线（从 ghost 到正确插槽） */
  function updateMagnetLine(
    ghostPos: THREE.Vector3 | null,
    targetSlotPos: THREE.Vector3 | null,
    distance: number,
    partColor: string
  ) {
    if (!renderer.value) return;
    if (!ghostPos || !targetSlotPos || distance > 0.72) {
      if (magnetLine) {
        renderer.value.scene.remove(magnetLine);
        magnetLine = null;
        magnetLineMat = null;
      }
      return;
    }
    // 创建或更新辅助线
    const points = [ghostPos, targetSlotPos];
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    if (!magnetLine) {
      magnetLineMat = new THREE.LineDashedMaterial({
        color: distance < 0.6 ? 0x10b981 : new THREE.Color(partColor).getHex(),
        dashSize: 0.08,
        gapSize: 0.06,
        transparent: true,
        opacity: distance < 0.6 ? 0.85 : 0.45,
        depthTest: false
      });
      magnetLine = new THREE.Line(geo, magnetLineMat);
      magnetLine.renderOrder = 998;
      magnetLine.computeLineDistances();
      renderer.value.scene.add(magnetLine);
    } else {
      magnetLine.geometry.dispose();
      magnetLine.geometry = geo;
      magnetLine.computeLineDistances();
      if (magnetLineMat) {
        magnetLineMat.color.setHex(distance < 0.6 ? 0x10b981 : new THREE.Color(partColor).getHex());
        magnetLineMat.opacity = distance < 0.6 ? 0.85 : 0.45;
      }
    }
  }

  function computeAttachOffset(part: PartDef): [number, number, number] {
    if (part.kind === "cpu") return [0, 0.06, 0];
    if (part.kind === "memory") return [0, 0.12, 0];
    if (part.kind === "storage") return [0, 0.05, 0];
    if (part.kind === "gpu") return [0, 0.18, 0];
    if (part.kind === "psu") return [0, 0.3, 0];
    return [0, 0, 0];
  }

  // 监听安装状态变化
  watch(
    () => opts.installed.value,
    (newInstalled) => {
      for (const part of opts.parts.value) {
        const slotId = newInstalled[part.id];
        if (slotId) {
          if (!partMeshes.has(part.id)) placePartOnSlot(part.id, slotId);
          else setSlotState(slotId, "installed");
        } else if (partMeshes.has(part.id)) {
          removePart(part.id);
        }
      }
    },
    { deep: true }
  );

  // 监听高亮
  watch(
    () => opts.highlightedSlot.value,
    (id) => setHighlight(id)
  );

  // 监听引导模式 / 当前步骤：重建引导光柱
  watch(
    [() => opts.tutorialMode.value, () => opts.currentStep.value, () => opts.completed.value],
    () => {
      rebuildTargetPillar();
    }
  );

  // 监听通关
  watch(
    () => opts.completed.value,
    (c) => {
      if (c && renderer.value) {
        renderer.value.post.enableBloom(0.85);
        // 启动 6s 镜头自旋
        startCinematicSpin();
        // 隐藏引导光柱 / 虚线
        disposeTargetPillar();
        disposeGuideLine();
      } else if (renderer.value) {
        renderer.value.post.setBloomStrength(0);
      }
    }
  );

  onBeforeUnmount(() => {
    disposeTargetPillar();
    disposeGuideLine();
    renderer.value?.dispose();
    renderer.value = null;
  });

  /**
   * 装机特写视角：相机移动到 currentStep 对应插槽的 45° 斜上特写
   * 500ms easeInOutCubic
   */
  function focusView() {
    if (!renderer.value) return;
    const slot = DEFAULT_SLOTS.find((s) => s.kind === opts.currentStep.value);
    if (!slot) return;
    const sx = slot.position[0];
    const sy = slot.position[1];
    const sz = slot.position[2];
    // 视角：slot 同方位的 60% 距离 + Y 高 2.2 + Z 偏移 1.5（让玩家能看清插槽）
    const fp: [number, number, number] = [sx * 0.6, sy + 2.2, sz * 0.6 + 1.5];
    const startPos = renderer.value.camera.position.clone();
    const startTarget = renderer.value.controls.target.clone();
    const endPos = new THREE.Vector3(...fp);
    const endTarget = new THREE.Vector3(sx, sy, sz);
    const startTime = performance.now();
    const duration = 500;
    const prevMaxPolar = renderer.value.controls.maxPolarAngle;
    renderer.value.controls.maxPolarAngle = Math.PI;
    renderer.value.controls.enabled = false;
    const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const animate = () => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(elapsed / duration, 1);
      const k = easeInOutCubic(t);
      renderer.value!.camera.position.lerpVectors(startPos, endPos, k);
      renderer.value!.controls.target.lerpVectors(startTarget, endTarget, k);
      renderer.value!.camera.lookAt(renderer.value.controls.target);
      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        renderer.value!.controls.maxPolarAngle = prevMaxPolar;
        renderer.value!.controls.update();
        renderer.value!.controls.enabled = true;
      }
    };
    requestAnimationFrame(animate);
  }

  return {
    renderer,
    slotManager,
    init,
    placePartOnSlot,
    removePart,
    resetScene,
    setSlotState,
    setHighlight,
    setView,
    focusView,
    buildGhost,
    flyBackToCatalog,
    getNearestSlot,
    getSlotPosition,
    getSlotScreenPos,
    triggerErrorShake,
    updateMagnetLine,
    updateGuideLine,
    rebuildTargetPillar,
    startCinematicSpin
  };
}

function isLowEnd() {
  const cores = navigator.hardwareConcurrency ?? 4;
  if (cores < 4) return true;
  if (/Mobi|Android/i.test(navigator.userAgent)) return true;
  return false;
}
