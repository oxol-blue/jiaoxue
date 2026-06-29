import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MOTHERBOARD_PCB_BUMP, MOTHERBOARD_PCB_COLOR, M2_PCB_BUMP, M2_PCB_COLOR, GPU_PCB_BUMP, GPU_PCB_COLOR } from "./PcbTextureFactory";
import type { PartDef, PartKind } from "./types";

/** 共享材质池（按 key 缓存，避免重复创建） */
const SHARED_MATS = new Map<string, THREE.MeshPhysicalMaterial>();
/** 共享几何池 */
const SHARED_GEOS = new Map<string, THREE.BufferGeometry>();

function matCached(key: string, factory: () => THREE.MeshPhysicalMaterial): THREE.MeshPhysicalMaterial {
  if (!SHARED_MATS.has(key)) SHARED_MATS.set(key, factory());
  return SHARED_MATS.get(key)!;
}

function geoCached(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
  if (!SHARED_GEOS.has(key)) SHARED_GEOS.set(key, factory());
  return SHARED_GEOS.get(key)!;
}

/**
 * 部件模型工厂
 * 1. 优先用 GLTFLoader 加载外部 .glb
 * 2. 失败 / 未配置 URL 时回退到程序化高细节模型
 * 3. 缓存避免重复加载
 */
export class PartFactory {
  private loader: GLTFLoader;
  private cache = new Map<string, Promise<THREE.Group>>();
  private dracoLoader: DRACOLoader;

  constructor() {
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
    this.dracoLoader.setDecoderConfig({ type: "js" });
    this.loader = new GLTFLoader();
    this.loader.setDRACOLoader(this.dracoLoader);
  }

  /** 加载（可能异步）；返回 group 的 promise。失败回退到程序化。 */
  loadPart(def: PartDef, onLoaded?: (g: THREE.Group) => void): Promise<THREE.Group> {
    if (!def.modelUrl) return Promise.resolve(this.buildProcedural(def));
    const cached = this.cache.get(def.modelUrl);
    if (cached) return cached;
    const p = new Promise<THREE.Group>((resolve) => {
      this.loader.load(
        def.modelUrl!,
        (gltf: GLTF) => {
          const group = this.normalizeGltf(gltf, def);
          onLoaded?.(group);
          resolve(group);
        },
        undefined,
        () => {
          const fb = this.buildProcedural(def);
          onLoaded?.(fb);
          resolve(fb);
        }
      );
    });
    this.cache.set(def.modelUrl, p);
    return p;
  }

  private normalizeGltf(gltf: GLTF, def: PartDef): THREE.Group {
    const root = new THREE.Group();
    root.name = `gltf-${def.id}`;
    const model = gltf.scene;
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            const mm = m as THREE.MeshStandardMaterial;
            if ("envMapIntensity" in mm) mm.envMapIntensity = 1.0;
            if ("side" in mm) mm.side = THREE.FrontSide;
          });
        }
      }
    });
    // 自适应尺寸：根据 def.size 等比缩放到包围盒
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    const target = Math.max(def.size[0], def.size[1], def.size[2]);
    if (maxDim > 0) {
      const s = target / maxDim;
      model.scale.setScalar(s);
    }
    // 中心化
    const center = new THREE.Vector3();
    box.getCenter(center);
    model.position.sub(center.multiplyScalar(target / maxDim));
    root.add(model);
    return root;
  }

  /** 程序化建模（GLTF 缺失时的占位与回退，保留高细节结构） */
  buildProcedural(def: PartDef): THREE.Group {
    const g = new THREE.Group();
    g.name = `proc-${def.id}`;
    if (def.kind === "cpu") this.buildCPU(g, def);
    else if (def.kind === "memory") this.buildMemory(g, def);
    else if (def.kind === "storage") this.buildStorage(g, def);
    else if (def.kind === "gpu") this.buildGPU(g, def);
    else if (def.kind === "psu") this.buildPSU(g, def);
    g.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    return g;
  }

  private mat(color: number, opts: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
    return new THREE.MeshPhysicalMaterial({ color, ...opts });
  }

  /** 增强材质工厂：默认带上 clearcoat + 轻微 iridescence，让金属更精致 */
  private matPremium(color: number, opts: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
    return new THREE.MeshPhysicalMaterial({
      color,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2,
      iridescence: 0.12,
      iridescenceIOR: 1.3,
      ...opts
    });
  }

  /**
   * 拉丝金属：metalness=1.0 + anisotropy=0.85，给金属面"拉丝"方向感
   * 共享材质池：同色同参数的金属件只创建一份
   */
  private matBrushedMetal(color: number, rotation = 0, opts: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
    const key = `brushed-${color.toString(16)}-${rotation.toFixed(2)}-${JSON.stringify(opts)}`;
    return matCached(key, () =>
      new THREE.MeshPhysicalMaterial({
        color,
        metalness: 1.0,
        roughness: 0.32,
        anisotropy: 0.85,
        anisotropyRotation: rotation,
        envMapIntensity: 1.2,
        ...opts
      })
    );
  }

  /** 共享材质访问：PCB 主板深绿磨砂亚光 */
  private matPcbMotherboard() {
    return matCached("pcb-mb", () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: MOTHERBOARD_PCB_COLOR(),
        bumpMap: MOTHERBOARD_PCB_BUMP(),
        bumpScale: 0.012,
        roughness: 0.7,
        metalness: 0.18,
        clearcoat: 0.4,
        clearcoatRoughness: 0.35
      })
    );
  }

  /** 共享材质访问：GPU PCB 深蓝 */
  private matPcbGpu() {
    return matCached("pcb-gpu", () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: GPU_PCB_COLOR(),
        bumpMap: GPU_PCB_BUMP(),
        bumpScale: 0.01,
        roughness: 0.7,
        metalness: 0.15
      })
    );
  }

  /** 共享材质访问：M.2 PCB 深绿 */
  private matPcbM2() {
    return matCached("pcb-m2", () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: M2_PCB_COLOR(),
        bumpMap: M2_PCB_BUMP(),
        bumpScale: 0.008,
        roughness: 0.7,
        metalness: 0.1
      })
    );
  }

  /**
   * ARGB 灯条材质（已彻底关停 — 用户要求完全无光污染）
   * 保留函数签名（避免大量代码改动），但 emissiveIntensity = 0，材质为纯白哑光塑料。
   */
  private argbMat(hex: number, phase = 0, intensity = 0) {
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.55,
      metalness: 0.05
    });
  }

  /** ARGB 标记 — 已彻底关停，改为 no-op（不再被 useThreeScene 收集） */
  private markArgb(mesh: THREE.Mesh, phase = 0) {
    return mesh;
  }

  private buildCPU(g: THREE.Group, def: PartDef) {
    // PCB 基板（带走线纹理 + 磨砂亚光）
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.9, def.size[1] * 0.5, def.size[2] * 0.95),
      this.matPcbMotherboard()
    );
    pcb.position.y = 0;
    g.add(pcb);

    // PCB 金色触点边（拉丝镀金）
    const goldEdge = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.92, def.size[1] * 0.08, def.size[2] * 0.97),
      this.matBrushedMetal(0xd4a951, 0, { roughness: 0.18, metalness: 1.0 })
    );
    goldEdge.position.y = -def.size[1] * 0.22;
    g.add(goldEdge);

    // IHS 金属顶盖（亮银 + 镀铬反光 + 拉丝）
    const ihsW = def.size[0] * 0.65;
    const ihsH = def.size[1] * 0.7;
    const ihsD = def.size[2] * 0.6;
    const ihs = new THREE.Mesh(
      new RoundedBoxGeometry(ihsW, ihsH, ihsD, 2, Math.min(ihsW, ihsH, ihsD) * 0.06),
      this.matBrushedMetal(0xd9dce4, Math.PI / 2, { clearcoat: 0.55, clearcoatRoughness: 0.12 })
    );
    ihs.position.y = def.size[1] * 0.6;
    g.add(ihs);

    // IHS 激光刻字（深色丝印条 + 浅色丝印）
    const text = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.5, def.size[1] * 0.06, def.size[2] * 0.14),
      this.mat(0x1a1f2c, { roughness: 0.6, metalness: 0.4 })
    );
    text.position.set(0, def.size[1] * 0.97, def.size[2] * 0.18);
    g.add(text);
    // 细刻字高光
    const textShine = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.5, def.size[1] * 0.005, def.size[2] * 0.14),
      this.mat(0xffffff, { roughness: 0.4, metalness: 0.6 })
    );
    textShine.position.set(0, def.size[1] * 1.005, def.size[2] * 0.18);
    g.add(textShine);

    // 压杆 group（latch 动画用，从开 → 锁紧 rotation.z=-0.6 → 0）
    const leverGroup = new THREE.Group();
    leverGroup.name = "cpuLever";
    leverGroup.userData.latchKind = "cpu";
    leverGroup.userData.latchFrom = { rotation: { z: -0.6 } };
    leverGroup.userData.latchTo = { rotation: { z: 0 } };
    leverGroup.userData.latchDuration = 0.5;
    const lever = new THREE.Mesh(
      new THREE.CylinderGeometry(def.size[1] * 0.05, def.size[1] * 0.05, def.size[2] * 0.7, 12),
      this.matPremium(0xc8ccd5, { roughness: 0.25, metalness: 0.92 })
    );
    lever.rotation.z = Math.PI / 2;
    leverGroup.add(lever);
    // 压杆顶端球形手柄
    const handle = new THREE.Mesh(
      new THREE.SphereGeometry(def.size[1] * 0.07, 12, 8),
      this.matPremium(0x9aa0aa, { roughness: 0.3, metalness: 0.9 })
    );
    handle.position.set(def.size[2] * 0.35, 0, 0);
    leverGroup.add(handle);
    // 初始状态：开
    leverGroup.rotation.z = -0.6;
    leverGroup.position.set(def.size[0] * 0.55, def.size[1] * 0.4, 0);
    g.add(leverGroup);

    // 金三角指示（亮金哑光，无自发光）
    const tri = new THREE.Mesh(
      new THREE.ConeGeometry(def.size[2] * 0.08, 0.005, 3),
      this.mat(0xffaa00, { roughness: 0.35, metalness: 0.85 })
    );
    tri.position.set(-def.size[0] * 0.36, def.size[1] * 0.98, -def.size[2] * 0.36);
    tri.rotation.x = Math.PI / 2;
    g.add(tri);

    // CPU 顶部 ARGB 灯环（已彻底关停 — 删除以避免任何发光）

    // 触点阵列（金色 LGA 触点，7×7 更密集）
    const pinMat = this.matPremium(0xd4a951, { roughness: 0.15, metalness: 1.0 });
    for (let i = -3; i <= 3; i++) {
      for (let j = -3; j <= 3; j++) {
        if (Math.abs(i) + Math.abs(j) > 4) continue;
        const pin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, def.size[1] * 0.45, 4),
          pinMat
        );
        pin.position.set(i * def.size[0] * 0.1, -def.size[1] * 0.28, j * def.size[2] * 0.1);
        g.add(pin);
      }
    }

    // 散热贴片细节（IHS 上的纹理线）
    for (let i = -1; i <= 1; i++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(def.size[0] * 0.45, def.size[1] * 0.5, 0.008),
        this.mat(0xb8bcc4, { roughness: 0.4, metalness: 0.85 })
      );
      fin.position.set(0, def.size[1] * 0.6, i * def.size[2] * 0.18);
      g.add(fin);
    }
  }

  private buildMemory(g: THREE.Group, def: PartDef) {
    // 竖直站立的内存条：size = [thickness(X)=0.06, height(Y)=0.45, length(Z)=1.8]
    // 局部坐标系：底部 y=0（接触插槽），顶部 y=height；长度方向 Z；厚度方向 X
    const thick = def.size[0];    // 0.06 PCB 厚度
    const height = def.size[1];   // 0.45 内存条整体高度
    const length = def.size[2];   // 1.8 内存条长度（沿主板 Z 轴方向）

    // PCB（带 M.2 走线纹理，绿色调）— 竖立站立
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(thick, height, length),
      this.matPcbM2()
    );
    pcb.position.y = height * 0.5; // PCB 底部 y=0, 顶部 y=height
    g.add(pcb);

    // 散热马甲（钛白银色 + 拉丝 + 圆角，覆盖 PCB 上部 55%，下部露出 DRAM 颗粒）
    const shroudW = thick * 1.04;
    const shroudH = height * 0.55;
    const shroudD = length * 0.94;
    const shroud = new THREE.Mesh(
      new RoundedBoxGeometry(shroudW, shroudH, shroudD, 2, Math.min(shroudW, shroudH, shroudD) * 0.08),
      this.matBrushedMetal(0xe8eaed, 0, { clearcoat: 0.4, clearcoatRoughness: 0.18 })
    );
    shroud.position.y = height * 0.725; // 马甲底部 height*0.45, 顶部 height*1.0
    g.add(shroud);

    // 散热鳍片（亮银，沿 Z 长边方向 10 片排列，在上部马甲区域）
    for (let i = 0; i < 10; i++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(thick * 0.96, height * 0.48, 0.004),
        this.mat(0xc8ccd2, { roughness: 0.55, metalness: 0.55 })
      );
      fin.position.set(0, height * 0.725, -length * 0.45 + i * length * 0.1);
      g.add(fin);
    }

    // 顶部塑料外形条（白色哑光，无发光）— 模仿高端内存顶部导光条外形但无发光
    const lightBar = new THREE.Mesh(
      new THREE.BoxGeometry(thick * 0.9, height * 0.08, length * 0.6),
      this.mat(0xf5f5f7, { roughness: 0.55, metalness: 0.05 })
    );
    lightBar.position.y = height * 0.96;
    g.add(lightBar);

    // 顶部装饰条（深色拉丝，沿 Z 方向贯穿）
    const topStripe = new THREE.Mesh(
      new THREE.BoxGeometry(thick * 0.95, height * 0.03, length * 0.95),
      this.mat(0x4a5260, { roughness: 0.5, metalness: 0.6 })
    );
    topStripe.position.y = height * 0.995;
    g.add(topStripe);

    // 品牌丝印（中间深色 logo 块，置于顶部塑料条中央）
    const logo = new THREE.Mesh(
      new THREE.BoxGeometry(thick * 0.2, height * 0.04, length * 0.12),
      this.mat(0x1a1f2c, { roughness: 0.4, metalness: 0.5 })
    );
    logo.position.set(0, height * 0.96, 0);
    g.add(logo);

    // 金手指（PCB 底部，插入 DIMM 插槽）— 沿 Z 长边方向贯穿
    const gold = new THREE.Mesh(
      new THREE.BoxGeometry(thick * 0.92, height * 0.1, length * 0.88),
      this.matPremium(0xd4a951, { roughness: 0.12, metalness: 1.0 })
    );
    gold.position.set(0, height * 0.05, 0);
    g.add(gold);

    // 防呆缺口（金手指附近的缺口，DDR5 标准位置偏移）— 沿 Z 方向的薄挡片
    const notch = new THREE.Mesh(
      new THREE.BoxGeometry(thick * 1.1, height * 0.1, length * 0.03),
      this.mat(0x0f3a23, { roughness: 0.7 })
    );
    notch.position.set(0, height * 0.05, -length * 0.22);
    g.add(notch);

    // DRAM 颗粒 ×8（黑色方形芯片，PCB 正面，沿 Z 方向排布 — 真实 DDR5 内存条最显眼特征）
    const chipThick = thick * 0.22;
    const chipH = height * 0.22;
    const chipD = length * 0.085;
    const chipMat = this.matPremium(0x0a0a0e, { roughness: 0.5, metalness: 0.4 });
    for (let i = 0; i < 8; i++) {
      const chip = new THREE.Mesh(
        new THREE.BoxGeometry(chipThick, chipH, chipD),
        chipMat
      );
      chip.position.set(
        thick * 0.5 + chipThick * 0.5,
        height * 0.3,
        -length * 0.38 + i * length * 0.11
      );
      g.add(chip);
      // 颗粒顶面丝印（深色标签）
      const chipLabel = new THREE.Mesh(
        new THREE.BoxGeometry(chipThick * 0.85, 0.001, chipD * 0.75),
        this.mat(0x2a2e36, { roughness: 0.55, metalness: 0.45 })
      );
      chipLabel.position.set(
        thick * 0.5 + chipThick,
        height * 0.3 + chipH * 0.5,
        -length * 0.38 + i * length * 0.11
      );
      g.add(chipLabel);
    }

    // 内存卡扣 latch group（两端卡扣，沿 Z 方向两端，从开 → 合拢 rotation.x=-0.35 → 0）
    // 真实 DIMM 卡扣位于插槽两端，这里作为内存条 group 的一部分以跟随动画
    const memLatchCfg = {
      latchKind: "memory",
      latchFrom: { rotation: { x: -0.35 } },
      latchTo: { rotation: { x: 0 } },
      latchDuration: 0.45
    };
    for (const dz of [-1, 1]) {
      const latch = new THREE.Group();
      latch.name = `memLatch_${dz > 0 ? "back" : "front"}`;
      latch.userData = { ...memLatchCfg, latchFrom: { rotation: { x: -0.35 } }, latchTo: { rotation: { x: 0 } } };
      // 卡扣立柱（竖直立柱，Y 高、X 薄、Z 短）
      const clip = new THREE.Mesh(
        new THREE.BoxGeometry(thick * 0.55, height * 0.5, length * 0.03),
        this.matPremium(0xe8e8e8, { roughness: 0.45, metalness: 0.4 })
      );
      latch.add(clip);
      // 卡扣锁钩（向内存条中部方向的小钩子）
      const hook = new THREE.Mesh(
        new THREE.BoxGeometry(thick * 0.65, height * 0.1, length * 0.025),
        this.matPremium(0xc8ccd5, { roughness: 0.3, metalness: 0.8 })
      );
      hook.position.set(0, 0, -dz * length * 0.02);
      latch.add(hook);
      // 卡扣锁钩末端的小球（增加视觉细节）
      const knob = new THREE.Mesh(
        new THREE.SphereGeometry(thick * 0.18, 8, 6),
        this.matPremium(0xc8ccd5, { roughness: 0.3, metalness: 0.8 })
      );
      knob.position.set(0, height * 0.2, -dz * length * 0.03);
      latch.add(knob);
      latch.position.set(0, height * 0.4, dz * length * 0.5);
      latch.rotation.x = -0.35;
      g.add(latch);
    }
  }

  private buildStorage(g: THREE.Group, def: PartDef) {
    // M.2 22x80 PCB（带细走线纹理）
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0], def.size[1] * 0.4, def.size[2]),
      this.matPcbM2()
    );
    pcb.position.y = 0;
    g.add(pcb);

    // 主控芯片（深灰金属感）
    const controller = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.18, def.size[1] * 0.4, def.size[2] * 0.3),
      this.matPremium(0x2a2e36, { roughness: 0.45, metalness: 0.55 })
    );
    controller.position.set(-def.size[0] * 0.28, def.size[1] * 0.4, 0);
    g.add(controller);
    // 主控丝印
    const ctrlLabel = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.14, def.size[1] * 0.005, def.size[2] * 0.26),
      this.mat(0x9aa0aa, { roughness: 0.5, metalness: 0.7 })
    );
    ctrlLabel.position.set(-def.size[0] * 0.28, def.size[1] * 0.6, 0);
    g.add(ctrlLabel);

    // 闪存颗粒 × 2（亮银顶面）
    for (let i = 0; i < 2; i++) {
      const chip = new THREE.Mesh(
        new THREE.BoxGeometry(def.size[0] * 0.15, def.size[1] * 0.5, def.size[2] * 0.3),
        this.matPremium(0x3a3e48, { roughness: 0.5, metalness: 0.5 })
      );
      chip.position.set(-def.size[0] * 0.05 + i * def.size[0] * 0.18, def.size[1] * 0.45, 0);
      g.add(chip);
      // 颗粒顶面丝印
      const chipTop = new THREE.Mesh(
        new THREE.BoxGeometry(def.size[0] * 0.13, def.size[1] * 0.005, def.size[2] * 0.26),
        this.mat(0xc8ccd2, { roughness: 0.4, metalness: 0.6 })
      );
      chipTop.position.set(-def.size[0] * 0.05 + i * def.size[0] * 0.18, def.size[1] * 0.7, 0);
      g.add(chipTop);
    }

    // NVM 贴纸（浅银色）
    const label = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.5, def.size[1] * 0.05, def.size[2] * 0.5),
      this.mat(0xe8eaed, { roughness: 0.7, metalness: 0.2 })
    );
    label.position.set(def.size[0] * 0.25, def.size[1] * 0.22, 0);
    g.add(label);
    // 贴纸上的小色块（容量标识）— 已彻底关停自发光
    const labelMark = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.08, def.size[1] * 0.005, def.size[2] * 0.12),
      this.mat(0x06b6d4, { roughness: 0.4, metalness: 0.3 })
    );
    labelMark.position.set(def.size[0] * 0.15, def.size[1] * 0.25, 0);
    g.add(labelMark);

    // 金手指接口
    const gold = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.12, def.size[1] * 0.1, def.size[2] * 0.95),
      this.matPremium(0xd4a951, { roughness: 0.12, metalness: 1.0 })
    );
    gold.position.set(-def.size[0] * 0.44, -def.size[1] * 0.1, 0);
    g.add(gold);

    // 2222 缺口
    const notch = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.025, def.size[1] * 0.5, def.size[2] * 0.95),
      this.mat(0x0f3a23, { roughness: 0.7 })
    );
    notch.position.set(-def.size[0] * 0.3, 0, 0);
    g.add(notch);

    // 散热马甲（半包裹，可选）
    const heatshield = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.55, def.size[1] * 0.6, def.size[2] * 0.4),
      this.matPremium(0x9aa0aa, { roughness: 0.4, metalness: 0.85, clearcoat: 0.4 })
    );
    heatshield.position.set(def.size[0] * 0.18, def.size[1] * 0.5, 0);
    g.add(heatshield);
    // 散热马甲上的装饰线
    for (let i = 0; i < 4; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(def.size[0] * 0.5, def.size[1] * 0.005, 0.005),
        this.mat(0x4a5260, { roughness: 0.5, metalness: 0.7 })
      );
      stripe.position.set(def.size[0] * 0.18, def.size[1] * 0.82, -def.size[2] * 0.14 + i * def.size[2] * 0.08);
      g.add(stripe);
    }

    // 尾部螺丝 latch group（latch 动画用，rotation.y: 0 → 5π 拧紧）
    const screwGroup = new THREE.Group();
    screwGroup.name = "storageScrew";
    screwGroup.userData.latchKind = "storage";
    screwGroup.userData.latchFrom = { rotation: { y: 0 } };
    screwGroup.userData.latchTo = { rotation: { y: 5 * Math.PI } };
    screwGroup.userData.latchDuration = 0.4;
    const screwHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.022, 12),
      this.matPremium(0xc8ccd5, { roughness: 0.3, metalness: 0.92 })
    );
    screwGroup.add(screwHead);
    // 十字槽（2 条细黑条）
    for (let i = 0; i < 2; i++) {
      const slot = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.005, 0.008),
        this.mat(0x0a0a0e, { roughness: 0.6 })
      );
      slot.rotation.y = (i / 2) * Math.PI;
      slot.position.y = 0.013;
      screwGroup.add(slot);
    }
    screwGroup.position.set(def.size[0] * 0.46, 0.04, 0);
    screwGroup.rotation.y = 0;
    g.add(screwGroup);
  }

  private buildGPU(g: THREE.Group, def: PartDef) {
    // PCIE 金手指（拉丝镀金）
    const goldFinger = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.45, def.size[1] * 0.1, def.size[2] * 0.85),
      this.matBrushedMetal(0xd4a951, 0, { roughness: 0.12, metalness: 1.0 })
    );
    goldFinger.position.set(-def.size[0] * 0.28, -def.size[1] * 0.4, 0);
    g.add(goldFinger);

    // PCB（带 GPU 走线纹理）
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0], def.size[1] * 0.3, def.size[2]),
      this.matPcbGpu()
    );
    pcb.position.y = 0;
    g.add(pcb);

    // 金属背板（黑色拉丝，防止 PCB 弯曲 — 真实显卡标配）
    const backplate = new THREE.Mesh(
      new RoundedBoxGeometry(def.size[0] * 0.98, def.size[1] * 0.12, def.size[2] * 1.02, 2, 0.01),
      this.matBrushedMetal(0x1a1f2c, Math.PI / 2, { clearcoat: 0.4, clearcoatRoughness: 0.2, roughness: 0.4 })
    );
    backplate.position.y = -def.size[1] * 0.25;
    g.add(backplate);
    // 背板尾部开孔（深色凹陷区，模拟散热开孔）
    const bpVent = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.7, def.size[1] * 0.08, def.size[2] * 0.3),
      this.mat(0x0a0a0e, { roughness: 0.6 })
    );
    bpVent.position.set(def.size[0] * 0.1, -def.size[1] * 0.25, def.size[2] * 0.2);
    g.add(bpVent);
    // 背板品牌丝印
    const bpLogo = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.15, 0.002, def.size[2] * 0.4),
      this.mat(0x4a5260, { roughness: 0.4, metalness: 0.7 })
    );
    bpLogo.position.set(-def.size[0] * 0.3, -def.size[1] * 0.19, 0);
    g.add(bpLogo);

    // 塑料挡板（拉丝亮银）
    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.05, def.size[1] * 0.8, def.size[2] * 1.1),
      this.matBrushedMetal(0xb8bcc4, Math.PI / 2, { roughness: 0.35, metalness: 0.9 })
    );
    bracket.position.set(def.size[0] * 0.5, 0, 0);
    g.add(bracket);

    // 散热外壳（深灰银 + 拉丝 + 圆角）
    const shroudW = def.size[0] * 0.95;
    const shroudH = def.size[1] * 0.7;
    const shroudD = def.size[2] * 0.95;
    const shroud = new THREE.Mesh(
      new RoundedBoxGeometry(shroudW, shroudH, shroudD, 2, Math.min(shroudW, shroudH, shroudD) * 0.06),
      this.matBrushedMetal(0x2a2e38, Math.PI / 2, { clearcoat: 0.45, clearcoatRoughness: 0.18 })
    );
    shroud.position.y = def.size[1] * 0.4;
    g.add(shroud);

    // 散热鳍片
    for (let i = 0; i < 14; i++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(def.size[0] * 0.9, def.size[1] * 0.5, 0.004),
        this.mat(0x3a3e48, { roughness: 0.55, metalness: 0.55 })
      );
      fin.position.set(0, def.size[1] * 0.4, -def.size[2] * 0.46 + i * def.size[2] * 0.07);
      g.add(fin);
    }

    // 双风扇（带 userData.spin 标记，主程序驱动旋转）
    for (const x of [-def.size[0] * 0.25, def.size[0] * 0.25]) {
      const fanFrame = new THREE.Mesh(
        new THREE.CylinderGeometry(def.size[2] * 0.4, def.size[2] * 0.4, def.size[1] * 0.1, 24),
        this.matPremium(0x1a1f2c, { roughness: 0.55, metalness: 0.45 })
      );
      fanFrame.position.set(x, def.size[1] * 0.8, 0);
      fanFrame.rotation.x = Math.PI / 2;
      g.add(fanFrame);

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(def.size[2] * 0.13, def.size[2] * 0.13, def.size[1] * 0.13, 16),
        this.matPremium(0x4a5260, { roughness: 0.4, metalness: 0.55 })
      );
      hub.position.set(x, def.size[1] * 0.85, 0);
      hub.rotation.x = Math.PI / 2;
      g.add(hub);

      // 扇叶组（旋转单元）
      const fanGroup = new THREE.Group();
      fanGroup.position.set(x, def.size[1] * 0.83, 0);
      fanGroup.userData.spin = true;
      fanGroup.userData.spinAxis = "z";
      g.add(fanGroup);

      for (let i = 0; i < 7; i++) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(def.size[2] * 0.6, def.size[1] * 0.08, def.size[2] * 0.12),
          this.mat(0x2a2e38, { roughness: 0.55, metalness: 0.4 })
        );
        blade.rotation.x = Math.PI / 2;
        blade.rotation.z = (i / 7) * Math.PI * 2;
        blade.translateZ(def.size[2] * 0.18);
        fanGroup.add(blade);
      }
      // 中心 hub 顶面（已彻底关停自发光 — 改为暗灰金属）
      const hubTop = new THREE.Mesh(
        new THREE.CylinderGeometry(def.size[2] * 0.08, def.size[2] * 0.08, 0.005, 12),
        this.mat(0x1a1f2c, { roughness: 0.4, metalness: 0.5 })
      );
      hubTop.position.set(x, def.size[1] * 0.92, 0);
      hubTop.rotation.x = Math.PI / 2;
      g.add(hubTop);
    }

    // 顶部 RGB 灯带（已彻底关停 — 删除以避免任何发光）

    // 外接供电接口（12V-2x6 风格，位于显卡顶部 — 真实显卡标配）
    const powerConn = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.12, def.size[1] * 0.5, def.size[2] * 0.35),
      this.matPremium(0x1a1f2c, { roughness: 0.5, metalness: 0.5 })
    );
    powerConn.position.set(-def.size[0] * 0.3, def.size[1] * 0.55, 0);
    g.add(powerConn);
    // 供电接口针脚（4×3 细密排列）
    const powerPinMat = this.matPremium(0xd4a951, { roughness: 0.2, metalness: 1.0 });
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) {
        const pin = new THREE.Mesh(
          new THREE.BoxGeometry(0.015, 0.015, 0.015),
          powerPinMat
        );
        pin.position.set(
          -def.size[0] * 0.3 + (i - 1.5) * 0.025,
          def.size[1] * 0.8,
          -0.04 + j * 0.04
        );
        g.add(pin);
      }
    }
    // 供电接口侧边（亮银包边）
    const powerEdge = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.13, def.size[1] * 0.52, 0.005),
      this.mat(0x9aa0aa, { roughness: 0.3, metalness: 0.9 })
    );
    powerEdge.position.set(-def.size[0] * 0.3, def.size[1] * 0.55, def.size[2] * 0.18);
    g.add(powerEdge);

    // IO 接口（DisplayPort / HDMI 金属包边）
    for (let i = 0; i < 3; i++) {
      const io = new THREE.Mesh(
        new THREE.BoxGeometry(def.size[0] * 0.07, def.size[1] * 0.25, def.size[2] * 0.18),
        this.matPremium(0x2a2e36, { roughness: 0.45, metalness: 0.6 })
      );
      io.position.set(def.size[0] * 0.51, -def.size[1] * 0.2, -def.size[2] * 0.3 + i * def.size[2] * 0.3);
      g.add(io);
      // 金属包边（亮银细条）
      const ioEdge = new THREE.Mesh(
        new THREE.BoxGeometry(def.size[0] * 0.005, def.size[1] * 0.27, def.size[2] * 0.2),
        this.mat(0x9aa0aa, { roughness: 0.3, metalness: 0.9 })
      );
      ioEdge.position.set(def.size[0] * 0.535, -def.size[1] * 0.2, -def.size[2] * 0.3 + i * def.size[2] * 0.3);
      g.add(ioEdge);
    }

    // PCIe 尾部卡扣 latch group（latch 动画用，rotation.z: -0.5 → 0 扣上）
    const pcieLatch = new THREE.Group();
    pcieLatch.name = "gpuPcieLatch";
    pcieLatch.userData.latchKind = "gpu";
    pcieLatch.userData.latchFrom = { rotation: { z: -0.5 } };
    pcieLatch.userData.latchTo = { rotation: { z: 0 } };
    pcieLatch.userData.latchDuration = 0.4;
    const latchClip = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.12, 0.08),
      this.matPremium(0xc8ccd5, { roughness: 0.3, metalness: 0.9 })
    );
    pcieLatch.add(latchClip);
    // 卡扣顶钩
    const latchHook = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.04, 0.05),
      this.matPremium(0x9aa0aa, { roughness: 0.4, metalness: 0.8 })
    );
    latchHook.position.y = 0.06;
    pcieLatch.add(latchHook);
    pcieLatch.position.set(-def.size[0] * 0.45, 0.05, 0);
    pcieLatch.rotation.z = -0.5;
    g.add(pcieLatch);

    // IO 挡板螺丝 latch group（同步拧紧）
    const ioScrew = new THREE.Group();
    ioScrew.name = "gpuIoScrew";
    ioScrew.userData.latchKind = "gpu";
    ioScrew.userData.latchFrom = { rotation: { y: 0 } };
    ioScrew.userData.latchTo = { rotation: { y: 4 * Math.PI } };
    ioScrew.userData.latchDuration = 0.4;
    ioScrew.userData.latchDelay = 0.05;
    const screwMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.018, 10),
      this.matPremium(0xc8ccd5, { roughness: 0.3, metalness: 0.9 })
    );
    ioScrew.add(screwMesh);
    // 十字槽
    const ioSlot = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.003, 0.005),
      this.mat(0x0a0a0e, { roughness: 0.6 })
    );
    ioSlot.position.y = 0.011;
    ioScrew.add(ioSlot);
    ioScrew.position.set(def.size[0] * 0.51, -def.size[1] * 0.42, def.size[2] * 0.3);
    g.add(ioScrew);
  }

  private buildPSU(g: THREE.Group, def: PartDef) {
    // 金属外壳（深灰 + 拉丝 + 圆角）
    const bodyW = def.size[0];
    const bodyH = def.size[1];
    const bodyD = def.size[2];
    const body = new THREE.Mesh(
      new RoundedBoxGeometry(bodyW, bodyH, bodyD, 2, Math.min(bodyW, bodyH, bodyD) * 0.04),
      this.matBrushedMetal(0x22252e, Math.PI / 2, { clearcoat: 0.3, roughness: 0.45 })
    );
    body.position.y = 0;
    g.add(body);

    // 顶部装饰条（亮银拉丝）
    const topStripe = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.95, 0.01, def.size[2] * 0.95),
      this.mat(0x9aa0aa, { roughness: 0.4, metalness: 0.9 })
    );
    topStripe.position.set(0, def.size[1] * 0.51, 0);
    g.add(topStripe);

    // 风扇护网
    const guard = new THREE.Mesh(
      new THREE.CylinderGeometry(def.size[2] * 0.45, def.size[2] * 0.45, 0.005, 24),
      this.matPremium(0x4a5260, { roughness: 0.55, metalness: 0.85 })
    );
    guard.position.set(0, def.size[1] * 0.5, 0);
    guard.rotation.x = Math.PI / 2;
    g.add(guard);
    // 护网条纹（10 根细金属条）
    for (let i = 0; i < 10; i++) {
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.005, 0.005, def.size[2] * 0.85),
        this.mat(0x2a2e36, { roughness: 0.5, metalness: 0.7 })
      );
      rib.position.set(0, def.size[1] * 0.5, 0);
      rib.rotation.x = Math.PI / 2;
      rib.rotation.z = (i / 10) * Math.PI * 2;
      rib.translateX(def.size[2] * 0.4);
      g.add(rib);
    }

    // 风扇（旋转单元，PSU 风扇方向与 GPU 相反 → spinReverse 标记）
    const fanGroup = new THREE.Group();
    fanGroup.position.set(0, def.size[1] * 0.5, 0);
    fanGroup.userData.spin = true;
    fanGroup.userData.spinAxis = "z";
    fanGroup.userData.spinReverse = true;
    fanGroup.rotation.x = Math.PI / 2;
    g.add(fanGroup);

    for (let i = 0; i < 5; i++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(def.size[2] * 0.7, def.size[1] * 0.06, def.size[2] * 0.12),
        this.mat(0x1a1f2c, { roughness: 0.6, metalness: 0.3 })
      );
      blade.rotation.x = Math.PI / 2;
      blade.rotation.z = (i / 5) * Math.PI * 2;
      blade.translateZ(def.size[2] * 0.18);
      fanGroup.add(blade);
    }

    // 铭牌（白底 + 80PLUS 金牌标识）
    const label = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.7, def.size[1] * 0.4, def.size[2] * 0.02),
      this.mat(0xe8eaed, { roughness: 0.7, metalness: 0.2 })
    );
    label.position.set(0, 0, def.size[2] * 0.51);
    g.add(label);
    // 80PLUS 金牌标识（纯金属哑光，无自发光）
    const gold = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.12, def.size[1] * 0.18, def.size[2] * 0.005),
      this.mat(0xd4a951, { roughness: 0.3, metalness: 0.9 })
    );
    gold.position.set(-def.size[0] * 0.25, 0, def.size[2] * 0.515);
    g.add(gold);

    // 24pin 接口
    const conn = new THREE.Mesh(
      new THREE.BoxGeometry(def.size[0] * 0.2, def.size[1] * 0.7, def.size[2] * 0.3),
      this.matPremium(0x3a3e48, { roughness: 0.55, metalness: 0.5 })
    );
    conn.position.set(def.size[0] * 0.35, 0, -def.size[2] * 0.4);
    g.add(conn);
    // 24pin 针脚（2×12 细密金色）
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 12; j++) {
        const pin = new THREE.Mesh(
          new THREE.BoxGeometry(0.012, def.size[1] * 0.5, 0.012),
          this.matPremium(0xd4a951, { roughness: 0.2, metalness: 1.0 })
        );
        pin.position.set(def.size[0] * 0.35 + (i - 0.5) * 0.04, 0, -def.size[2] * 0.4 + (j - 5.5) * 0.025);
        g.add(pin);
      }
    }

    // 模组化输出接口（4 个不同形状的接口）
    const ports = [
      { w: 0.06, h: 0.5, d: 0.15, kind: "cpu" },     // CPU 8pin
      { w: 0.06, h: 0.5, d: 0.15, kind: "pcie" },    // PCIe 6+2
      { w: 0.06, h: 0.4, d: 0.12, kind: "sata" },    // SATA
      { w: 0.06, h: 0.45, d: 0.13, kind: "molex" }   // Peripheral
    ];
    for (let i = 0; i < 4; i++) {
      const port = new THREE.Mesh(
        new THREE.BoxGeometry(ports[i].w, ports[i].h, ports[i].d),
        this.matPremium(0x1a1f2c, { roughness: 0.55, metalness: 0.5 })
      );
      port.position.set(-def.size[0] * 0.35 + i * def.size[0] * 0.12, 0, -def.size[2] * 0.45);
      g.add(port);
      // 接口底色（彩色描边模拟不同用途）
      const portTrim = new THREE.Mesh(
        new THREE.BoxGeometry(ports[i].w * 0.95, ports[i].h * 0.1, ports[i].d * 0.95),
        this.mat([0xef4444, 0x06b6d4, 0xfbbf24, 0x10b981][i], { roughness: 0.4, metalness: 0.3 })
      );
      portTrim.position.set(-def.size[0] * 0.35 + i * def.size[0] * 0.12, ports[i].h * 0.45, -def.size[2] * 0.45);
      g.add(portTrim);
    }

    // 4 颗螺丝 latch group（错相位 0.1s 依次拧紧，rotation.y: 0 → 3π）
    const screwPositions: Array<[number, number]> = [
      [-1, -1], [1, -1], [-1, 1], [1, 1]
    ];
    for (let i = 0; i < 4; i++) {
      const [sx, sz] = screwPositions[i];
      const screw = new THREE.Group();
      screw.name = `psuScrew_${i}`;
      screw.userData.latchKind = "psu";
      screw.userData.latchFrom = { rotation: { y: 0 } };
      screw.userData.latchTo = { rotation: { y: 3 * Math.PI } };
      screw.userData.latchDuration = 0.4;
      screw.userData.latchDelay = i * 0.1;
      const screwHead = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.022, 12),
        this.matPremium(0xc8ccd5, { roughness: 0.3, metalness: 0.92 })
      );
      screw.add(screwHead);
      // 十字槽
      for (let j = 0; j < 2; j++) {
        const slot = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.005, 0.008),
          this.mat(0x0a0a0e, { roughness: 0.6 })
        );
        slot.rotation.y = (j / 2) * Math.PI;
        slot.position.y = 0.013;
        screw.add(slot);
      }
      screw.position.set(
        sx * def.size[0] * 0.45,
        def.size[1] * 0.51,
        sz * def.size[2] * 0.45
      );
      g.add(screw);
    }
  }

  dispose() {
    this.cache.clear();
    this.dracoLoader.dispose();
  }
}

/** 主板与机箱的程序化建模（始终用程序化，因为通常用 GLTF 替换） */
export function buildMotherboard(): THREE.Group {
  const g = new THREE.Group();
  g.name = "motherboard";
  // PCB（深绿磨砂亚光 + 走线纹理）
  const pcbMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: MOTHERBOARD_PCB_COLOR(),
    bumpMap: MOTHERBOARD_PCB_BUMP(),
    bumpScale: 0.015,
    roughness: 0.7,
    metalness: 0.18,
    clearcoat: 0.4,
    clearcoatRoughness: 0.35,
    iridescence: 0.06,
    iridescenceIOR: 1.3
  });
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(7, 0.14, 6), pcbMat);
  pcb.position.set(0, 0, 0);
  pcb.castShadow = true; pcb.receiveShadow = true;
  g.add(pcb);

  // PCB 走线（亮蓝白细线）
  const traceMat = new THREE.MeshPhysicalMaterial({ color: 0xb8d4f0, roughness: 0.4, metalness: 0.6 });
  for (let i = -3; i <= 3; i++) {
    const trace = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 5.2), traceMat);
    trace.position.set(i * 0.9, 0.076, 0);
    g.add(trace);
  }
  // 横向走线
  for (let i = -2; i <= 2; i++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.012, 0.04), traceMat);
    t.position.set(0, 0.076, i * 1.1);
    g.add(t);
  }

  // 芯片组散热片（带品牌感）
  const chipset = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.18, 0.8),
    new THREE.MeshPhysicalMaterial({ color: 0x6b7689, roughness: 0.35, metalness: 0.85 })
  );
  chipset.position.set(-2.0, 0.18, 1.4);
  chipset.castShadow = true;
  g.add(chipset);
  // 散热鳍片
  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.13, 0.012),
      new THREE.MeshPhysicalMaterial({ color: 0x4a5567, roughness: 0.45, metalness: 0.8 })
    );
    fin.position.set(-2.0, 0.24, -0.35 + i * 0.14);
    g.add(fin);
  }
  // 芯片组 logo 装饰（用小色块）— 已彻底关停自发光
  const logo = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.01, 0.3),
    new THREE.MeshPhysicalMaterial({ color: 0x06b6d4, roughness: 0.5, metalness: 0.3 })
  );
  logo.position.set(-2.0, 0.28, 1.4);
  g.add(logo);

  // CPU 插座
  const socketBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.05, 1.1),
    new THREE.MeshPhysicalMaterial({ color: 0x2a2a32, roughness: 0.7, metalness: 0.3 })
  );
  socketBase.position.set(0, 0.1, 0.8);
  g.add(socketBase);
  const socketCover = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.04, 0.9),
    new THREE.MeshPhysicalMaterial({ color: 0x6b7079, roughness: 0.5, metalness: 0.65 })
  );
  socketCover.position.set(0, 0.14, 0.8);
  g.add(socketCover);
  // 插座针脚阵
  for (let i = -4; i <= 4; i++) {
    for (let j = -3; j <= 3; j++) {
      const pin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.02, 4),
        new THREE.MeshPhysicalMaterial({ color: 0xc8b878, roughness: 0.2, metalness: 0.95 })
      );
      pin.position.set(i * 0.1, 0.085, 0.8 + j * 0.12);
      g.add(pin);
    }
  }
  // 插座拉杆
  const lever = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.5, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xc8ccd5, roughness: 0.3, metalness: 0.9 })
  );
  lever.position.set(0.55, 0.16, 0.8);
  lever.rotation.z = Math.PI / 2;
  g.add(lever);

  // DIMM 槽 ×4
  for (let i = 0; i < 4; i++) {
    const dimm = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.2, 2.0),
      new THREE.MeshPhysicalMaterial({ color: 0x1a1a1a, roughness: 0.6, metalness: 0.4 })
    );
    dimm.position.set(1.8, 0.17, -1.2 + i * 0.5);
    g.add(dimm);
    // DIMM 卡扣（白色）
    for (const dx of [-0.06, 0.06]) {
      const clip = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.1, 0.1),
        new THREE.MeshPhysicalMaterial({ color: 0xe8e8e8, roughness: 0.5, metalness: 0.2 })
      );
      clip.position.set(1.8 + dx, 0.19, -1.2 + i * 0.5 + 1.0);
      g.add(clip);
    }
  }

  // PCIE 槽 ×2
  for (let i = 0; i < 2; i++) {
    const pcie = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.14, 0.14),
      new THREE.MeshPhysicalMaterial({ color: 0x1a1a1a, roughness: 0.7, metalness: 0.3 })
    );
    pcie.position.set(-1.0, 0.12, -0.4 - i * 0.5);
    g.add(pcie);
    // PCIE 卡扣
    const pcieClip = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.1, 0.08),
      new THREE.MeshPhysicalMaterial({ color: 0xc8ccd5, roughness: 0.3, metalness: 0.9 })
    );
    pcieClip.position.set(0.15, 0.15, -0.4 - i * 0.5);
    g.add(pcieClip);
  }

  // M.2 槽
  const m2 = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.04, 0.32),
    new THREE.MeshPhysicalMaterial({ color: 0x0e3a2a, roughness: 0.7, metalness: 0.1 })
  );
  m2.position.set(2.2, 0.08, -2.3);
  g.add(m2);
  // M.2 螺丝柱
  const m2Screw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.08, 8),
    new THREE.MeshPhysicalMaterial({ color: 0xc8ccd5, roughness: 0.3, metalness: 0.9 })
  );
  m2Screw.position.set(2.9, 0.1, -2.3);
  g.add(m2Screw);

  // 24pin ATX 电源接口
  const atx = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.16, 0.5),
    new THREE.MeshPhysicalMaterial({ color: 0x2a2a32, roughness: 0.6 })
  );
  atx.position.set(3.2, 0.15, 2.5);
  g.add(atx);
  // ATX 针脚（细密）
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 12; j++) {
      const pin = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.04, 0.02),
        new THREE.MeshPhysicalMaterial({ color: 0xd4a951, roughness: 0.2, metalness: 0.95 })
      );
      pin.position.set(3.13 + i * 0.08, 0.18, 2.3 + j * 0.035);
      g.add(pin);
    }
  }

  // I/O 接口区（带 USB/网口/音频细节）
  const ioBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.5, 1.4),
    new THREE.MeshPhysicalMaterial({ color: 0x1a1a22, roughness: 0.6, metalness: 0.4 })
  );
  ioBox.position.set(-3.4, 0.2, 2.5);
  g.add(ioBox);
  // USB 接口 ×3
  for (let i = 0; i < 3; i++) {
    const usb = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.18, 0.14),
      new THREE.MeshPhysicalMaterial({ color: 0x0a0a14, roughness: 0.4 })
    );
    usb.position.set(-3.42, 0.25, 2.0 + i * 0.4);
    g.add(usb);
    // USB 内部蓝色
    const usbInner = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.1, 0.1),
      new THREE.MeshPhysicalMaterial({ color: 0x2563eb, emissive: 0x1e40af, emissiveIntensity: 0 })
    );
    usbInner.position.set(-3.43, 0.25, 2.0 + i * 0.4);
    g.add(usbInner);
  }
  // RJ45 网口
  const rj45 = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.18, 0.2),
    new THREE.MeshPhysicalMaterial({ color: 0x0a0a14, roughness: 0.4 })
  );
  rj45.position.set(-3.42, 0.25, 2.95);
  g.add(rj45);
  // 音频接口 ×3
  for (let i = 0; i < 3; i++) {
    const audio = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.04, 12),
      new THREE.MeshPhysicalMaterial({ color: 0x0a0a14 })
    );
    audio.position.set(-3.42, 0.13, 1.95 + i * 0.15);
    audio.rotation.z = Math.PI / 2;
    g.add(audio);
  }

  // CMOS 电池（银色纽扣）
  const cmos = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.05, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xd8dde2, roughness: 0.25, metalness: 0.9 })
  );
  cmos.position.set(2.6, 0.1, 0.4);
  g.add(cmos);
  // CMOS 表面刻字
  const cmosLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.001, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x888888, roughness: 0.5 })
  );
  cmosLabel.position.set(2.6, 0.125, 0.4);
  g.add(cmosLabel);

  // 散热片 ×2（VRM）
  for (let i = 0; i < 2; i++) {
    const vrm = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.25, 0.5),
      new THREE.MeshPhysicalMaterial({ color: 0x4a5567, roughness: 0.4, metalness: 0.85 })
    );
    vrm.position.set(-0.7 + i * 0.5, 0.2, 1.6);
    g.add(vrm);
    // VRM 鳍片
    for (let j = 0; j < 4; j++) {
      const vf = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.18, 0.01),
        new THREE.MeshPhysicalMaterial({ color: 0x3a4557, roughness: 0.5, metalness: 0.8 })
      );
      vf.position.set(-0.7 + i * 0.5, 0.22, 1.4 + j * 0.12);
      g.add(vf);
    }
  }

  // SATA 接口 ×4
  for (let i = 0; i < 4; i++) {
    const sata = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.06, 0.08),
      new THREE.MeshPhysicalMaterial({ color: 0x2a2a32, roughness: 0.5 })
    );
    sata.position.set(2.8, 0.14, -0.5 + i * 0.12);
    sata.rotation.y = Math.PI / 2;
    g.add(sata);
  }

  // 风扇接口
  for (let i = 0; i < 2; i++) {
    const fan = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.06, 0.16),
      new THREE.MeshPhysicalMaterial({ color: 0x1a1a22, roughness: 0.5 })
    );
    fan.position.set(2.6, 0.12, 1.0 + i * 0.25);
    g.add(fan);
  }

  // 螺丝孔位（4 个角）
  for (const [x, z] of [[-3.2, -2.6], [3.2, -2.6], [-3.2, 2.6], [3.2, 2.6]] as Array<[number, number]>) {
    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12),
      new THREE.MeshPhysicalMaterial({ color: 0xc8ccd5, roughness: 0.3, metalness: 0.9 })
    );
    hole.position.set(x, 0.05, z);
    g.add(hole);
  }

  // 主板边缘白色印刷装饰（mock 文字条）
  for (let i = 0; i < 3; i++) {
    const deco = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.005, 0.04),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.6 })
    );
    deco.position.set(-3.1, 0.082, 1.4 + i * 0.18);
    g.add(deco);
  }

  // Debug LED ×4（CPU/DRAM/VGA/BOOT，红色→绿色，主程序驱动通关启动序列）
  const ledDefs = [
    { name: "cpu", x: 2.4, z: 1.5, color: 0xef4444 },
    { name: "dram", x: 2.4, z: 1.32, color: 0xef4444 },
    { name: "vga", x: 2.4, z: 1.14, color: 0xef4444 },
    { name: "boot", x: 2.4, z: 0.96, color: 0x10b981 }
  ];
  for (const ld of ledDefs) {
    const led = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.02, 16),
      new THREE.MeshPhysicalMaterial({
        color: 0x4a4a4a,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
        roughness: 0.4,
        metalness: 0.3
      })
    );
    led.position.set(ld.x, 0.085, ld.z);
    led.userData.debugLed = ld.name;
    led.userData.ledBaseColor = ld.color;
    g.add(led);
  }
  // Debug LED 标签（小型丝印）
  for (const ld of ledDefs) {
    const tag = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.005, 0.005),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.6 })
    );
    tag.position.set(ld.x - 0.07, 0.082, ld.z);
    g.add(tag);
  }

  return g;
}

export function buildCase(): THREE.Group {
  const g = THREE.Group.prototype.clone.call(new THREE.Group()) as THREE.Group;
  g.name = "case";
  // 主板托盘（拉丝浅灰钢板）— 保留作为视觉底座
  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.05, 7),
    new THREE.MeshPhysicalMaterial({ color: 0x4a5260, roughness: 0.55, metalness: 0.6 })
  );
  tray.position.y = -0.4;
  tray.receiveShadow = true;
  g.add(tray);

  // 主板托盘边框（细金属条，强化底座轮廓）
  const trayRimMat = new THREE.MeshPhysicalMaterial({ color: 0x9aa0aa, roughness: 0.4, metalness: 0.85 });
  const rimH = new THREE.BoxGeometry(8.1, 0.04, 0.06);
  const rimD = new THREE.BoxGeometry(0.06, 0.04, 7.1);
  const rim1 = new THREE.Mesh(rimH, trayRimMat); rim1.position.set(0, -0.37, 3.5); g.add(rim1);
  const rim2 = new THREE.Mesh(rimH, trayRimMat); rim2.position.set(0, -0.37, -3.5); g.add(rim2);
  const rim3 = new THREE.Mesh(rimD, trayRimMat); rim3.position.set(4, -0.37, 0); g.add(rim3);
  const rim4 = new THREE.Mesh(rimD, trayRimMat); rim4.position.set(-4, -0.37, 0); g.add(rim4);

  // 已移除：4 块亚克力侧板（挡视线）
  // 已移除：顶部金属面板（挡视线）
  // 已移除：顶部网孔面板（挡视线）
  // 已移除：顶部 I/O 接口区（挡视线）
  // 已移除：前面板 + ARGB 竖/横灯条（光污染）
  // 已移除：电源按钮 ARGB 发光（光污染）
  // 已移除：品牌 logo 镂空发光区（光污染）

  // 走线孔位
  for (const [x, z] of [[-2.5, -2.8], [2.5, -2.8], [0, -2.8]] as Array<[number, number]>) {
    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.1, 16),
      new THREE.MeshPhysicalMaterial({ color: 0x0a0a0e })
    );
    hole.position.set(x, 0.05, z);
    g.add(hole);
  }

  // 电源仓（独立隔舱，位于主板下方与主板托盘下方）— 已移除左右侧板（挡视线），仅保留底板与背板
  const psuShelf = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.06, 2.2),
    new THREE.MeshPhysicalMaterial({ color: 0x2a2e36, roughness: 0.5, metalness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.2, iridescence: 0.12, iridescenceIOR: 1.3 })
  );
  psuShelf.position.set(-2.5, -0.42, -2.2);
  g.add(psuShelf);
  // 电源仓背板（开槽面：仅后侧一面，避免 PSU 部件穿过）— 与 PSU body 中心同高
  const psuBack = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.36, 0.04),
    new THREE.MeshPhysicalMaterial({ color: 0x1a1a22, roughness: 0.5, metalness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.2 })
  );
  psuBack.position.set(-2.5, -0.22, -3.3);
  g.add(psuBack);
  // 已移除 PSU 仓左右侧板（-1.25 / -3.75 位置）— 避免挡视线

  // 已移除：机箱底部脚垫（与桌面冲突，且无视觉增益）

  return g;
}

/** 内置 5 个部件的默认 PartDef（GLTF URL 留空时回退程序化） */
export const DEFAULT_PARTS: PartDef[] = [
  { id: "cpu", kind: "cpu", label: "Intel Core i7 处理器", shortLabel: "CPU", specs: "LGA1700 · 16核 · 5.0GHz", specChips: ["16核", "5.0GHz", "LGA1700"], color: "#fbbf24", size: [0.8, 0.1, 0.7], knowledgeId: "cpu" },
  { id: "memory", kind: "memory", label: "DDR5 16G 内存条", shortLabel: "内存", specs: "DDR5 · 6000MHz · 16GB", specChips: ["DDR5", "16GB", "6000MHz"], color: "#10b981", size: [0.06, 0.45, 1.8], knowledgeId: "memory" },
  { id: "storage", kind: "storage", label: "M.2 NVMe 1TB 固态硬盘", shortLabel: "M.2", specs: "PCIe 4.0 · 1TB · 7000MB/s", specChips: ["1TB", "7000MB/s", "PCIe4.0"], color: "#06b6d4", size: [1.0, 0.05, 0.4], knowledgeId: "storage" },
  { id: "gpu", kind: "gpu", label: "RTX 4070 独立显卡", shortLabel: "显卡", specs: "PCIe 4.0 · 12GB · GDDR6X", specChips: ["12GB", "GDDR6X", "PCIe4.0"], color: "#a855f7", size: [1.6, 0.18, 0.32], knowledgeId: "gpu" },
  { id: "psu", kind: "psu", label: "850W 金牌电源", shortLabel: "电源", specs: "80PLUS 金牌 · 850W · 全模组", specChips: ["850W", "金牌", "全模组"], color: "#64748b", size: [1.5, 0.3, 1.4], knowledgeId: "psu" }
];

/** 5 个插槽定义（相对主板坐标） */
export const DEFAULT_SLOTS: import("./types").SlotDef[] = [
  { id: "cpu", kind: "cpu", label: "CPU 插槽（LGA1700）", position: [0, 0.18, 0.8], size: [0.9, 0.1, 0.8], attachOffset: [0, 0.12, 0] },
  { id: "memory", kind: "memory", label: "DIMM 内存插槽", position: [1.8, 0.17, -0.7], size: [0.25, 0.2, 2.0], attachOffset: [0, 0, 0] },
  { id: "storage", kind: "storage", label: "M.2 插槽", position: [2.2, 0.1, -2.3], size: [1.7, 0.08, 0.35], attachOffset: [0, 0.07, 0] },
  { id: "gpu", kind: "gpu", label: "PCIe x16 插槽", position: [-1.0, 0.18, -0.65], size: [2.5, 0.18, 0.3], attachOffset: [0, 0.2, 0] },
  { id: "psu", kind: "psu", label: "电源仓", position: [-2.5, -0.22, -2.2], size: [1.5, 0.3, 1.4], attachOffset: [0, 0, 0] }
];
