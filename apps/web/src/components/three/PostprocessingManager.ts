import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

/** 暗角 Shader：屏幕边缘柔和变暗，强度可调 */
const VignetteShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    offset: { value: 1.05 },
    darkness: { value: 1.15 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float offset;
    uniform float darkness;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      // 距离中心 0~1
      vec2 uv = (vUv - vec2(0.5)) * vec2(offset);
      float dist = dot(uv, uv);
      // 温和曲线（offset/darkness 调明暗过渡）
      float vig = smoothstep(0.0, 0.85, 1.0 - dist * darkness);
      // 防止中心被压得过暗：保留 ≥ 0.78 的亮度
      vig = mix(0.78, 1.0, vig);
      gl_FragColor = vec4(texel.rgb * vig, texel.a);
    }
  `
};

/** 色彩微调：温和的暖色偏移 + 对比度补正，让场景更像'高级摄影' */
const ToneTintShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    warmTint: { value: 0.04 },
    contrast: { value: 1.05 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float warmTint;
    uniform float contrast;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      // 暖色偏移（R 升、B 微降）
      c.rgb += vec3(warmTint * 0.6, warmTint * 0.3, -warmTint * 0.3);
      // 对比度（围绕 0.5）
      c.rgb = (c.rgb - 0.5) * contrast + 0.5;
      gl_FragColor = c;
    }
  `
};

/** 抗锯齿 + Bloom + Vignette + ToneTint 组合；低端机可整体关闭 */
export class PostprocessingManager {
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private smaaPass: SMAAPass;
  private vignettePass: ShaderPass;
  private tintPass: ShaderPass;
  private outputPass: OutputPass;
  private lowQuality: boolean;
  private pixelRatio: number;

  constructor(composer: EffectComposer, lowQuality = false, pixelRatio = 1) {
    this.composer = composer;
    this.lowQuality = lowQuality;
    this.pixelRatio = pixelRatio;
    // Bloom 强度默认 0.18（无光污染时不放大），通关时再增强
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.18, 0.55, 0.6);
    this.bloomPass.threshold = 0.6;
    // SMAA（Subpixel Morphological AA）：质量优于 FXAA，边缘更锐利
    this.smaaPass = new SMAAPass();
    // 暗角（Vignette）：屏幕四周自然变暗，让视线聚焦中心
    this.vignettePass = new ShaderPass(VignetteShader);
    // 暖色 + 对比度微调：让画面更像'高级摄影'氛围
    this.tintPass = new ShaderPass(ToneTintShader);
    // OutputPass：处理色彩空间转换（sRGB 输出 + toneMapping）
    this.outputPass = new OutputPass();
  }

  applyToComposer() {
    if (this.lowQuality) return;
    // 顺序：RenderPass → Bloom → SMAA → Vignette → ToneTint → Output
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.smaaPass);
    this.composer.addPass(this.vignettePass);
    this.composer.addPass(this.tintPass);
    this.composer.addPass(this.outputPass);
  }

  enableBloom(strength = 0.8) {
    if (this.lowQuality) return;
    this.bloomPass.strength = strength;
  }

  setBloomStrength(s: number) {
    if (this.lowQuality) return;
    this.bloomPass.strength = s;
  }

  setVignetteStrength(darkness: number) {
    if (this.lowQuality) return;
    (this.vignettePass.material.uniforms as { darkness: { value: number } }).darkness.value = darkness;
  }

  setSize(w: number, h: number) {
    this.bloomPass.setSize(w, h);
    // SMAA 需要真实像素分辨率来加载 search/area 纹理
    this.smaaPass.setSize(w * this.pixelRatio, h * this.pixelRatio);
  }

  dispose() {
    this.bloomPass.dispose();
    this.smaaPass.dispose();
    this.vignettePass.dispose();
    this.tintPass.dispose();
    this.outputPass.dispose();
  }
}
