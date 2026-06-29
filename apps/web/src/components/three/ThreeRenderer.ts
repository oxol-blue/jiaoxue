import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { PostprocessingManager } from "./PostprocessingManager";

export interface RendererOptions {
  pixelRatioCap?: number;
  lowQuality?: boolean;
}

export class ThreeRenderer {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  composer: EffectComposer;
  post: PostprocessingManager;

  private container: HTMLElement;
  private animFrame = 0;
  private resizeObs: ResizeObserver | null = null;
  private pmrem: THREE.WebGLRenderTarget;
  private clock = new THREE.Clock();
  private updaters: Array<(dt: number, t: number) => void> = [];

  constructor(container: HTMLElement, options: RendererOptions = {}) {
    this.container = container;
    const w = Math.max(container.clientWidth, 10);
    const h = Math.max(container.clientHeight, 10);

    this.scene = new THREE.Scene();
    this.scene.background = null;

    // HDR 环境（PMREM）—— 强化金属反射
    const pmremGen = new THREE.PMREMGenerator(this.makeOffscreenRenderer());
    this.pmrem = pmremGen.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.pmrem.texture;
    this.scene.environmentIntensity = 0.85;
    pmremGen.dispose();

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 200);
    // 默认视角：高位俯视（约 30° 俯角），让主板 + 5 个插槽一目了然
    this.camera.position.set(5, 7, 8);

    this.renderer = new THREE.WebGLRenderer({ antialias: !options.lowQuality, alpha: true, powerPreference: "high-performance" });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, options.pixelRatioCap ?? 1.5));
    this.renderer.shadowMap.enabled = !options.lowQuality;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 2.5;
    this.controls.maxDistance = 28;
    // 放开 polar angle 限制：用户可以完全俯视（0.1）到仰视（π*0.85）主板
    this.controls.minPolarAngle = 0.1;
    this.controls.maxPolarAngle = Math.PI * 0.85;
    this.controls.enableZoom = true;
    this.controls.enableRotate = true;
    this.controls.enablePan = true;
    this.controls.zoomSpeed = 1.0;
    this.controls.rotateSpeed = 0.8;
    this.controls.panSpeed = 0.8;
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN
    };
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    };
    this.controls.update();

    // 后处理（Bloom 默认关闭，通关时启动）
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio, options.pixelRatioCap ?? 1.5));
    this.composer.setSize(w, h);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.post = new PostprocessingManager(this.composer, options.lowQuality, this.renderer.getPixelRatio());
    this.post.applyToComposer();

    this.setupEnvironment();
    this.setupResize();
    this.start();
  }

  private makeOffscreenRenderer(): THREE.WebGLRenderer {
    const r = new THREE.WebGLRenderer();
    r.setSize(1, 1);
    return r;
  }

  private setupEnvironment() {
    // 半球光（让整体更亮，避免黑色阴影）
    const hemi = new THREE.HemisphereLight(0xfff4d6, 0x5a6680, 0.7);
    this.scene.add(hemi);

    // 3 点布光：主光（带阴影）、补光（冷白无影）、轮廓光（侧后）
    const key = new THREE.DirectionalLight(0xfff1d6, 1.1);
    key.position.set(8, 12, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 50;
    key.shadow.camera.left = -10;
    key.shadow.camera.right = 10;
    key.shadow.camera.top = 10;
    key.shadow.camera.bottom = -10;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    // PCFSoftShadowMap 半径：让阴影边缘更柔
    key.shadow.radius = 6;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xc6d8ff, 0.5);
    fill.position.set(-6, 4, -4);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffe0a8, 0.4);
    rim.position.set(0, 5, -8);
    this.scene.add(rim);

    // 顶部补光（让机箱顶面更亮）
    const top = new THREE.DirectionalLight(0xffffff, 0.45);
    top.position.set(0, 10, 0);
    this.scene.add(top);

    // 顶部聚光灯（聚焦主体）
    const spot = new THREE.SpotLight(0xffffff, 1.2, 25, Math.PI / 6, 0.6, 1.2);
    spot.position.set(2, 9, 4);
    spot.target.position.set(0, 0, 0);
    this.scene.add(spot);
    this.scene.add(spot.target);

    // 内部暖色点光源（让机箱内部不死黑）
    const inner = new THREE.PointLight(0xffd9a3, 0.7, 16, 1.5);
    inner.position.set(0, 1, 0);
    this.scene.add(inner);

    // 冷蓝氛围点光源（左侧）
    const cool = new THREE.PointLight(0x3b82f6, 0.3, 14, 1.5);
    cool.position.set(-4, 1.5, 2);
    this.scene.add(cool);

    // 暖橙氛围点光源（右侧）
    const warm = new THREE.PointLight(0xfb923c, 0.25, 14, 1.5);
    warm.position.set(4, 1.5, 2);
    this.scene.add(warm);

    // 桌面平面（接收阴影）
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShadowMaterial({ opacity: 0.12 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 桌面纹理（Canvas 2D 绘制微木纹 / 网格线）
    const tex = this.buildDesktopTexture();

    // 桌面亮面（高反光：roughness 0.35、clearcoat 0.6）
    const surface = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshPhysicalMaterial({
        color: 0xece8df,
        roughness: 0.35,
        metalness: 0.1,
        clearcoat: 0.6,
        clearcoatRoughness: 0.18,
        envMapIntensity: 0.7,
        map: tex
      })
    );
    surface.rotation.x = -Math.PI / 2;
    surface.position.y = -1.21;
    surface.receiveShadow = true;
    this.scene.add(surface);

    // 渐变背景天空（球体）
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(50, 16, 8),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
          topColor: { value: new THREE.Color(0xf1f5f9) },
          bottomColor: { value: new THREE.Color(0xd6dde7) }
        },
        vertexShader: `varying vec3 vWorldPosition;
          void main() {
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPosition.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPosition;
          }`,
        fragmentShader: `uniform vec3 topColor;
          uniform vec3 bottomColor;
          varying vec3 vWorldPosition;
          void main() {
            float h = normalize(vWorldPosition).y;
            gl_FragColor = vec4(mix(bottomColor, topColor, max(h, 0.0)), 1.0);
          }`
      })
    );
    this.scene.add(sky);

    // 氛围光斑（左上 / 右下，加色混合，强度降低以减少光污染）
    const blobMat = (color: number) => new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.06,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false
    });
    const blob1 = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 12), blobMat(0x93c5fd));
    blob1.position.set(-12, 6, -8);
    this.scene.add(blob1);
    const blob2 = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 12), blobMat(0xfde68a));
    blob2.position.set(10, 4, -10);
    this.scene.add(blob2);
  }

  private setupResize() {
    this.resizeObs = new ResizeObserver(() => this.handleResize());
    this.resizeObs.observe(this.container);
  }

  /** 生成桌面纹理（Canvas 2D 绘制微纹理 + 网格） */
  private buildDesktopTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d")!;
    // 底色（米白）
    ctx.fillStyle = "#ece8df";
    ctx.fillRect(0, 0, 512, 512);
    // 暖色微木纹（细长横线 + 颜色变化）
    for (let i = 0; i < 200; i++) {
      const y = Math.random() * 512;
      ctx.strokeStyle = `rgba(${180 + Math.random() * 40}, ${170 + Math.random() * 30}, ${150 + Math.random() * 30}, ${0.04 + Math.random() * 0.06})`;
      ctx.lineWidth = 0.5 + Math.random() * 1.0;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(128, y + (Math.random() - 0.5) * 8, 384, y + (Math.random() - 0.5) * 8, 512, y);
      ctx.stroke();
    }
    // 暖橙光斑
    for (let i = 0; i < 12; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 30 + Math.random() * 80;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, "rgba(251, 146, 60, 0.06)");
      grad.addColorStop(1, "rgba(251, 146, 60, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // 冷蓝光斑
    for (let i = 0; i < 8; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 30 + Math.random() * 80;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, "rgba(59, 130, 246, 0.04)");
      grad.addColorStop(1, "rgba(59, 130, 246, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  /** 设置环境光强度（用于装机中环境光推进） */
  setEnvironmentIntensity(intensity: number) {
    this.scene.environmentIntensity = intensity;
  }

  handleResize() {
    const w = Math.max(this.container.clientWidth, 10);
    const h = Math.max(this.container.clientHeight, 10);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.post.setSize(w, h);
  }

  addUpdater(fn: (dt: number, t: number) => void) {
    this.updaters.push(fn);
  }

  removeUpdater(fn: (dt: number, t: number) => void) {
    this.updaters = this.updaters.filter((u) => u !== fn);
  }

  rotateCameraY(angle: number) {
    const pos = this.camera.position.clone().sub(this.controls.target);
    const r = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
    const theta = Math.atan2(pos.z, pos.x) + angle;
    this.camera.position.x = this.controls.target.x + r * Math.cos(theta);
    this.camera.position.z = this.controls.target.z + r * Math.sin(theta);
    this.controls.update();
  }

  resetCamera() {
    this.camera.position.set(5, 7, 8);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  /**
   * 预设视角 + 平滑过渡
   * @param name default | top | front | side | bottom
   * @param duration 过渡时长（ms）
   */
  setView(name: string, duration = 600) {
    const views: Record<string, { position: [number, number, number]; target: [number, number, number] }> = {
      default: { position: [5, 7, 8], target: [0, 0, 0] },
      top: { position: [0.001, 12, 0.001], target: [0, 0, 0] },
      front: { position: [0, 3, 12], target: [0, 0, 0] },
      side: { position: [12, 3, 0], target: [0, 0, 0] },
      bottom: { position: [0.001, -8, 0.001], target: [0, 0, 0] }
    };
    const view = views[name];
    if (!view) return;

    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const endPos = new THREE.Vector3(...view.position);
    const endTarget = new THREE.Vector3(...view.target);
    const startTime = performance.now();

    // 临时放开 polarAngle 限制（bottom 仰视需要）
    const prevMaxPolar = this.controls.maxPolarAngle;
    if (name === "bottom" || name === "top") {
      this.controls.maxPolarAngle = Math.PI;
    }

    // 过渡期间禁用 controls，避免与 OrbitControls 互相覆盖
    this.controls.enabled = false;

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const animate = () => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(elapsed / duration, 1);
      const k = easeInOutCubic(t);
      this.camera.position.lerpVectors(startPos, endPos, k);
      this.controls.target.lerpVectors(startTarget, endTarget, k);
      this.camera.lookAt(this.controls.target);
      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        this.controls.maxPolarAngle = prevMaxPolar;
        this.controls.update();
        this.controls.enabled = true;
      }
    };
    requestAnimationFrame(animate);
  }

  private start() {
    const tick = () => {
      this.animFrame = requestAnimationFrame(tick);
      const dt = this.clock.getDelta();
      const t = this.clock.getElapsedTime();
      this.controls.update();
      for (const u of this.updaters) u(dt, t);
      this.composer.render(dt);
    };
    tick();
  }

  dispose() {
    if (this.animFrame) cancelAnimationFrame(this.animFrame);
    this.resizeObs?.disconnect();
    this.updaters.length = 0;
    this.post.dispose();
    this.composer.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
    this.scene.traverse((obj) => {
      const m = obj as THREE.Mesh;
      // 几何 / 材质 dispose
      if (m.geometry) m.geometry.dispose();
      const mat = m.material;
      if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
      else if (mat) (mat as THREE.Material).dispose();
      // 灯光 dispose
      if ((obj as THREE.Light).isLight) (obj as THREE.Light).dispose?.();
    });
    // 释放 PMREM 渲染目标
    if (this.pmrem) this.pmrem.dispose();
    // 释放桌面 / 天空 / 阴影面等程序化 mesh 的几何 + 材质 + 纹理
    for (const obj of this.scene.children) {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) {
        for (const mm of mat) {
          mm.dispose();
          for (const k of Object.keys(mm) as Array<keyof THREE.Material>) {
            const v = (mm as unknown as Record<string, unknown>)[k as string] as unknown;
            if (v && typeof v === "object" && "isTexture" in v && (v as THREE.Texture).isTexture) {
              (v as THREE.Texture).dispose();
            }
          }
        }
      } else if (mat) {
        mat.dispose();
        for (const k of Object.keys(mat) as Array<keyof THREE.Material>) {
          const v = (mat as unknown as Record<string, unknown>)[k as string] as unknown;
          if (v && typeof v === "object" && "isTexture" in v && (v as THREE.Texture).isTexture) {
            (v as THREE.Texture).dispose();
          }
        }
      }
    }
    // 释放 PMREM 临时 renderer
    try { (this.pmrem as unknown as { _renderer?: THREE.WebGLRenderer })._renderer?.dispose?.(); } catch { /* noop */ }
  }
}
