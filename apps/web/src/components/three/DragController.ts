import * as THREE from "three";
import { audioManager } from "./AudioManager";
import type { PartDef } from "./types";
import { MAGNET_RADIUS, SNAP_RADIUS } from "./types";

export interface DragCallbacks {
  onStart: (part: PartDef) => void;
  onMove: (point: THREE.Vector3, nearestSlotId: string | null, distance: number) => void;
  onDrop: (part: PartDef, slotId: string | null) => void;
  /** 卡扣回弹到插槽 */
  onInstall: (part: PartDef, slotId: string) => void;
  /** 错误抖动 */
  onError: (part: PartDef, slotId: string) => void;
}

/**
 * 拖拽控制器
 * - 监听 DOM mouse 事件 + 监听 Three 画布
 * - 拖拽时用 raycaster 把鼠标投影到 z=0 平面获取 3D 拖拽点
 * - 临近插槽时进入 drag-near，松手后吸附判定
 */
export class DragController {
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private container: HTMLElement;
  private scene: THREE.Scene;
  private getNearestSlot: (point: THREE.Vector3) => { id: string; distance: number } | null;
  private getSlotPosition: (id: string) => THREE.Vector3 | null;
  private onSlotHover: (id: string | null) => void;
  private callbacks: DragCallbacks;
  private onDragStateChange?: (dragging: boolean) => void;
  /** 用真实部件模型构造 ghost（无则回退到 BoxGeometry） */
  private getGhostBuilder?: (part: PartDef) => THREE.Group;
  /** 错误放置时触发部件飞回动画（无回调则不飞回） */
  private onFlyBack?: (part: PartDef, fromPoint: THREE.Vector3, wrongSlotId: string) => void;
  /** 错误判定的回调（用于判断 part 是否能放入 slot） */
  private isCorrectSlot?: (partId: string, slotId: string) => boolean;
  /** 拖拽中通知外层更新磁吸辅助线 */
  private onMagnetLineUpdate?: (ghostPos: THREE.Vector3, targetSlotPos: THREE.Vector3 | null, distance: number, partColor: string, isCorrect: boolean) => void;

  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private raycaster = new THREE.Raycaster();
  private mouseNDC = new THREE.Vector2();
  private currentPart: PartDef | null = null;
  private ghost: THREE.Group | null = null;
  private ghostMaterial: THREE.MeshBasicMaterial | null = null;
  /** 飞回用：最近一次 nearest 落点（错误放置时从这里飞回） */
  private lastPoint: THREE.Vector3 | null = null;

  private onPointerDown = (e: PointerEvent) => this.handlePointerDown(e);
  private onPointerMove = (e: PointerEvent) => this.handlePointerMove(e);
  private onPointerUp = (e: PointerEvent) => this.handlePointerUp(e);

  constructor(opts: {
    renderer: THREE.WebGLRenderer;
    camera: THREE.PerspectiveCamera;
    container: HTMLElement;
    scene: THREE.Scene;
    getNearestSlot: (point: THREE.Vector3) => { id: string; distance: number } | null;
    getSlotPosition: (id: string) => THREE.Vector3 | null;
    onSlotHover: (id: string | null) => void;
    callbacks: DragCallbacks;
    onDragStateChange?: (dragging: boolean) => void;
    getGhostBuilder?: (part: PartDef) => THREE.Group;
    onFlyBack?: (part: PartDef, fromPoint: THREE.Vector3, wrongSlotId: string) => void;
    isCorrectSlot?: (partId: string, slotId: string) => boolean;
    onMagnetLineUpdate?: (ghostPos: THREE.Vector3, targetSlotPos: THREE.Vector3 | null, distance: number, partColor: string, isCorrect: boolean) => void;
  }) {
    this.renderer = opts.renderer;
    this.camera = opts.camera;
    this.container = opts.container;
    this.scene = opts.scene;
    this.getNearestSlot = opts.getNearestSlot;
    this.getSlotPosition = opts.getSlotPosition;
    this.onSlotHover = opts.onSlotHover;
    this.callbacks = opts.callbacks;
    this.onDragStateChange = opts.onDragStateChange;
    this.getGhostBuilder = opts.getGhostBuilder;
    this.onFlyBack = opts.onFlyBack;
    this.isCorrectSlot = opts.isCorrectSlot;
    this.onMagnetLineUpdate = opts.onMagnetLineUpdate;

    this.container.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
  }

  /** 启动一次拖拽（被 PartCard 鼠标按下触发） */
  startDragFromCard(part: PartDef, event: PointerEvent) {
    if (this.currentPart) return;
    audioManager.unlock();
    this.currentPart = part;
    this.onDragStateChange?.(true);
    this.callbacks.onStart(part);
    this.showGhost();
    this.updatePointer(event.clientX, event.clientY);
    this.handlePointerMove(event);
  }

  private handlePointerDown(e: PointerEvent) {
    // 拖拽起点由 PartCard 触发；画布上的 pointerdown 不启动拖拽
  }

  private handlePointerMove(e: PointerEvent) {
    if (!this.currentPart) return;
    this.updatePointer(e.clientX, e.clientY);
    const point = this.raycastToDragPlane();
    if (!point) return;
    this.lastPoint = point.clone();
    this.updateGhostPosition(point);
    const nearest = this.getNearestSlot(point);
    this.callbacks.onMove(point, nearest?.id ?? null, nearest?.distance ?? Infinity);
    this.onSlotHover(nearest && nearest.distance < MAGNET_RADIUS ? nearest.id : null);

    // 通知外层更新磁吸辅助线
    if (this.onMagnetLineUpdate && this.ghost) {
      const slotPos = nearest ? this.getSlotPosition(nearest.id) : null;
      const distance = nearest?.distance ?? Infinity;
      const correct = nearest ? (this.isCorrectSlot ? this.isCorrectSlot(this.currentPart.id, nearest.id) : true) : false;
      this.onMagnetLineUpdate(this.ghost.position.clone(), slotPos, distance, this.currentPart.color, correct);
    }
  }

  private handlePointerUp(e: PointerEvent) {
    if (!this.currentPart) return;
    this.updatePointer(e.clientX, e.clientY);
    const point = this.raycastToDragPlane();
    const nearest = point ? this.getNearestSlot(point) : null;
    const part = this.currentPart;
    this.currentPart = null;
    this.onDragStateChange?.(false);
    this.hideGhost();
    this.onSlotHover(null);
    // 拖拽结束：清除磁吸辅助线
    this.onMagnetLineUpdate?.(new THREE.Vector3(), null, Infinity, part.color, false);

    if (nearest && nearest.distance < MAGNET_RADIUS) {
      const slotPos = this.getSlotPosition(nearest.id);
      if (slotPos) {
        const correct = this.isCorrectSlot ? this.isCorrectSlot(part.id, nearest.id) : true;
        if (correct) {
          this.callbacks.onInstall(part, nearest.id);
          this.callbacks.onDrop(part, nearest.id);
        } else {
          // 错误放置：触发抖动 + 飞回
          this.callbacks.onError(part, nearest.id);
          this.onFlyBack?.(part, point ?? new THREE.Vector3(), nearest.id);
          this.callbacks.onDrop(part, null);
        }
      } else {
        this.callbacks.onDrop(part, null);
      }
    } else {
      this.callbacks.onDrop(part, null);
    }
    this.lastPoint = null;
  }

  private updatePointer(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouseNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private raycastToDragPlane(): THREE.Vector3 | null {
    this.raycaster.setFromCamera(this.mouseNDC, this.camera);
    const target = new THREE.Vector3();
    const hit = this.raycaster.ray.intersectPlane(this.dragPlane, target);
    return hit ? target : null;
  }

  private showGhost() {
    if (!this.currentPart || this.ghost) return;
    // 优先用回调构建真实模型 ghost
    if (this.getGhostBuilder) {
      const real = this.getGhostBuilder(this.currentPart);
      this.ghost = real;
    } else {
      // 回退：用半透明 cube 作为 ghost 占位
      const size = this.currentPart.size;
      const geo = new THREE.BoxGeometry(size[0] * 1.05, size[1] * 1.6, size[2] * 1.05);
      this.ghostMaterial = new THREE.MeshBasicMaterial({
        color: new THREE.Color(this.currentPart.color),
        transparent: true,
        opacity: 0.45,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, this.ghostMaterial);
      mesh.position.y = size[1] * 0.8;
      this.ghost = new THREE.Group();
      this.ghost.add(mesh);
      // 轮廓
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: this.currentPart.color, transparent: true, opacity: 0.9 })
      );
      edges.position.y = size[1] * 0.8;
      this.ghost.add(edges);
    }
    this.scene.add(this.ghost);
  }

  private hideGhost() {
    if (this.ghost) {
      this.scene.remove(this.ghost);
      this.ghost.traverse((o) => {
        if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
        const m = (o as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
        else if (m) (m as THREE.Material).dispose();
      });
      this.ghost = null;
    }
    this.ghostMaterial = null;
  }

  private updateGhostPosition(point: THREE.Vector3) {
    if (!this.ghost || !this.currentPart) return;
    const nearest = this.getNearestSlot(point);
    if (nearest && nearest.distance < SNAP_RADIUS) {
      const slotPos = this.getSlotPosition(nearest.id);
      if (slotPos) {
        this.ghost.position.set(slotPos.x, slotPos.y, slotPos.z);
        return;
      }
    }
    this.ghost.position.set(point.x, 0.6, point.z);
  }

  dispose() {
    this.container.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    this.hideGhost();
  }
}
