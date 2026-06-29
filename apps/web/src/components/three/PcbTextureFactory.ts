import * as THREE from "three";

/**
 * PCB 走线 + 焊盘纹理生成器
 * - 主板：深蓝绿底（#0a2a3a）+ 多层水平/垂直走线 + 圆形/方形焊盘
 * - GPU PCB：深蓝底（#0a1a2a）+ 较密走线 + 芯片轮廓
 * - M.2 PCB：深绿底（#0a3a1a）+ 单层细走线 + 2 个主控焊盘
 *
 * 通过 seed 注入的简单 LCG 让每次结果稳定但略有差异
 */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x1_0000_0000;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgb(r: number, g: number, b: number, a = 1) {
  return `rgba(${r | 0}, ${g | 0}, ${b | 0}, ${a})`;
}

interface PcbOpts {
  size?: number;
  baseColor?: string;
  traceColor?: string;
  padColor?: string;
  traceCount?: number;
  padCount?: number;
  /** 0..1 走线粗细相对尺寸 */
  traceWidthFactor?: number;
}

/** 主板深色 PCB 走线 colorMap */
export function makePcbColorMap(opts: PcbOpts = {}): THREE.CanvasTexture {
  const size = opts.size ?? 512;
  const base = opts.baseColor ?? "#0a2a3a";
  const trace = opts.traceColor ?? "#5a8a5e";
  const pad = opts.padColor ?? "#c8b878";
  const traceCount = opts.traceCount ?? 38;
  const padCount = opts.padCount ?? 26;
  const tw = opts.traceWidthFactor ?? 0.0035;

  const rnd = lcg(opts.traceCount ?? 9182);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  // 底色
  const [br, bg, bb] = hexToRgb(base);
  ctx.fillStyle = rgb(br, bg, bb);
  ctx.fillRect(0, 0, size, size);

  // 噪点（让表面有"毛玻璃"感）
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * 14;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);

  // 走线（横 + 纵）
  const [tr, tg, tb] = hexToRgb(trace);
  ctx.strokeStyle = rgb(tr, tg, tb, 0.45);
  ctx.lineCap = "round";
  for (let i = 0; i < traceCount; i++) {
    ctx.lineWidth = size * tw * (0.6 + rnd() * 1.0);
    const horizontal = rnd() > 0.5;
    ctx.beginPath();
    if (horizontal) {
      const y = rnd() * size;
      const x0 = rnd() * size * 0.5;
      const x1 = x0 + (rnd() * 0.5 + 0.3) * size;
      ctx.moveTo(x0, y);
      // 走线略弯
      ctx.bezierCurveTo(
        x0 + (x1 - x0) * 0.3,
        y + (rnd() - 0.5) * 20,
        x0 + (x1 - x0) * 0.7,
        y + (rnd() - 0.5) * 20,
        x1,
        y + (rnd() - 0.5) * 6
      );
    } else {
      const x = rnd() * size;
      const y0 = rnd() * size * 0.5;
      const y1 = y0 + (rnd() * 0.5 + 0.3) * size;
      ctx.moveTo(x, y0);
      ctx.bezierCurveTo(
        x + (rnd() - 0.5) * 20,
        y0 + (y1 - y0) * 0.3,
        x + (rnd() - 0.5) * 20,
        y0 + (y1 - y0) * 0.7,
        x + (rnd() - 0.5) * 6,
        y1
      );
    }
    ctx.stroke();
  }

  // 焊盘
  const [pr, pg, pb] = hexToRgb(pad);
  for (let i = 0; i < padCount; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = size * (0.006 + rnd() * 0.012);
    // 圆孔焊盘
    ctx.fillStyle = rgb(pr, pg, pb, 0.85);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // 中心钻孔
    ctx.fillStyle = rgb(0, 0, 0, 0.95);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // 少量方形贴片焊盘
  for (let i = 0; i < 10; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const w = size * (0.012 + rnd() * 0.018);
    ctx.fillStyle = rgb(pr, pg, pb, 0.7);
    ctx.fillRect(x, y, w, w * 0.45);
  }

  // 芯片轮廓（暗色矩形）
  for (let i = 0; i < 4; i++) {
    const x = rnd() * size * 0.85;
    const y = rnd() * size * 0.85;
    const w = size * (0.05 + rnd() * 0.08);
    const h = size * (0.04 + rnd() * 0.06);
    ctx.strokeStyle = rgb(20, 20, 28, 0.7);
    ctx.lineWidth = size * 0.002;
    ctx.strokeRect(x, y, w, h);
    // 内圈（芯片本体暗影）
    ctx.fillStyle = rgb(10, 10, 14, 0.5);
    ctx.fillRect(x + size * 0.003, y + size * 0.003, w - size * 0.006, h - size * 0.006);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** PCB bumpMap（让走线 / 焊盘有凹凸感） */
export function makePcbBumpMap(opts: { size?: number; baseColor?: string; traceCount?: number } = {}): THREE.CanvasTexture {
  const size = opts.size ?? 512;
  const base = opts.baseColor ?? "#808080";
  const traceCount = opts.traceCount ?? 38;
  const rnd = lcg(opts.traceCount ?? 2287);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  // 底（中性灰）
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // 走线（亮 = 凸起）
  ctx.strokeStyle = "#ffffff";
  ctx.lineCap = "round";
  for (let i = 0; i < traceCount; i++) {
    ctx.lineWidth = size * 0.0035 * (0.6 + rnd() * 1.0);
    const horizontal = rnd() > 0.5;
    ctx.beginPath();
    if (horizontal) {
      const y = rnd() * size;
      const x0 = rnd() * size * 0.5;
      const x1 = x0 + (rnd() * 0.5 + 0.3) * size;
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y + (rnd() - 0.5) * 4);
    } else {
      const x = rnd() * size;
      const y0 = rnd() * size * 0.5;
      const y1 = y0 + (rnd() * 0.5 + 0.3) * size;
      ctx.moveTo(x, y0);
      ctx.lineTo(x + (rnd() - 0.5) * 4, y1);
    }
    ctx.stroke();
  }

  // 焊盘（亮 = 凸起）
  for (let i = 0; i < 24; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = size * (0.006 + rnd() * 0.012);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 芯片轮廓（暗 = 凹）
  for (let i = 0; i < 4; i++) {
    const x = rnd() * size * 0.85;
    const y = rnd() * size * 0.85;
    const w = size * (0.05 + rnd() * 0.08);
    const h = size * (0.04 + rnd() * 0.06);
    ctx.fillStyle = "#3a3a3a";
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** 主板走线纹理（深蓝绿 + 多层走线） */
export const MOTHERBOARD_PCB_COLOR = () =>
  makePcbColorMap({ size: 512, baseColor: "#0a2a3a", traceColor: "#5a8a5e", padColor: "#c8b878", traceCount: 42, padCount: 28 });
/** 主板走线 bump */
export const MOTHERBOARD_PCB_BUMP = () =>
  makePcbBumpMap({ size: 512, traceCount: 42 });

/** GPU PCB（深蓝 + 较密走线） */
export const GPU_PCB_COLOR = () =>
  makePcbColorMap({ size: 512, baseColor: "#0a1a2a", traceColor: "#3a6a8e", padColor: "#d4a951", traceCount: 32, padCount: 18 });
export const GPU_PCB_BUMP = () =>
  makePcbBumpMap({ size: 512, traceCount: 32 });

/** M.2 PCB（深绿 + 单层细走线） */
export const M2_PCB_COLOR = () =>
  makePcbColorMap({ size: 512, baseColor: "#0a3a1a", traceColor: "#4a8a4e", padColor: "#c8b878", traceCount: 18, padCount: 12 });
export const M2_PCB_BUMP = () =>
  makePcbBumpMap({ size: 512, traceCount: 18 });
