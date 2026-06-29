import * as THREE from "three";

// Three.js 引擎层共享类型定义

export type PartKind = "cpu" | "memory" | "storage" | "gpu" | "psu";

export type SlotState =
  | "idle"
  | "hover"
  | "drag-near"
  | "installing"
  | "installed"
  | "error";

export interface SlotDef {
  id: string;
  kind: PartKind;
  label: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  size: [number, number, number];
  attachOffset?: [number, number, number];
}

export interface PartDef {
  id: string;
  kind: PartKind;
  label: string;
  shortLabel?: string;
  specs: string;
  /** 规格要点（用于卡片 chip 行，1-3 个） */
  specChips?: string[];
  color: string;
  /** 部件缩略图（base64 / 静态资源） */
  thumbnail?: string;
  /** GLTF URL，留空则用程序化占位 */
  modelUrl?: string;
  /** 程序化建模时的占位尺寸 */
  size: [number, number, number];
  knowledgeId: PartKind;
}

export type AssemblyEvent =
  | { type: "slot-hover"; slotId: string | null }
  | { type: "drag-start"; part: PartDef }
  | { type: "drag-move"; point: THREE.Vector3; nearestSlotId: string | null; distance: number }
  | { type: "drag-drop"; part: PartDef; slotId: string | null }
  | { type: "install-success"; part: PartDef; slotId: string }
  | { type: "install-error"; part: PartDef; slotId: string }
  | { type: "reset" }
  | { type: "complete" };

export type AssemblyListener = (e: AssemblyEvent) => void;

/** 安装顺序（新手模式） */
export const REQUIRED_ORDER: PartKind[] = ["cpu", "memory", "storage", "gpu", "psu"];

/** 磁吸距离（世界单位） */
export const MAGNET_RADIUS = 0.6;
/** 吸附阈值（自动对齐） */
export const SNAP_RADIUS = 0.18;
