/**
 * 配置检测评分引擎
 *
 * 对用户自行选配的硬件配置进行多维度性价比检测
 * 维度：场景贴合度(40%) + 性能均衡(30%) + 性价比(20%) + 电源匹配(10%)
 */

import type {
  RequirementScenario,
  SelectablePart,
  SelectedPartMap,
  PartCategory
} from "./requirements";
import { findPartById, calcTotalPrice } from "./requirements";

// ========== 类型定义 ==========

export interface EvaluationItem {
  level: "success" | "warning" | "error";
  message: string;
}

export interface EvaluationReport {
  /** 综合评分 0-100 */
  totalScore: number;
  /** 各维度得分 */
  dimensions: {
    fitness: { score: number; max: number; label: string }; // 场景贴合度
    balance: { score: number; max: number; label: string }; // 性能均衡
    value: { score: number; max: number; label: string }; // 性价比
    power: { score: number; max: number; label: string }; // 电源匹配
  };
  /** 逐项评价 */
  items: EvaluationItem[];
  /** 预估总价 */
  totalPrice: number;
}

/** CPU 与 GPU 的 performanceScore 相差超过此值视为瓶颈 */
const BOTTLENECK_THRESHOLD = 25;

// ========== 检测引擎 ==========

export function evaluateBuild(
  scenario: RequirementScenario,
  selected: SelectedPartMap
): EvaluationReport {
  const items: EvaluationItem[] = [];

  // 解析已选部件
  const cpuPart = selected.cpu ? findPartById(selected.cpu) : undefined;
  const gpuPart = selected.gpu ? findPartById(selected.gpu) : undefined;
  const ramPart = selected.ram ? findPartById(selected.ram) : undefined;
  const storagePart = selected.storage ? findPartById(selected.storage) : undefined;
  const psuPart = selected.psu ? findPartById(selected.psu) : undefined;
  const mbPart = selected.motherboard ? findPartById(selected.motherboard) : undefined;

  const totalPrice = calcTotalPrice(selected);
  const scenarioId = scenario.id;

  // 检查是否所有类别都已选配
  const allCategories: PartCategory[] = ["cpu", "motherboard", "gpu", "ram", "storage", "psu"];
  const missingCategories = allCategories.filter((c) => !selected[c]);
  if (missingCategories.length > 0) {
    const labels: Record<string, string> = {
      cpu: "CPU", motherboard: "主板", gpu: "显卡", ram: "内存", storage: "硬盘", psu: "电源"
    };
    items.push({
      level: "error",
      message: `还有未选配的类别：${missingCategories.map((c) => labels[c]).join("、")}`
    });
    // 未选齐时返回低分
    return {
      totalScore: 0,
      dimensions: {
        fitness: { score: 0, max: 40, label: "场景贴合度" },
        balance: { score: 0, max: 30, label: "性能均衡" },
        value: { score: 0, max: 20, label: "性价比" },
        power: { score: 0, max: 10, label: "电源匹配" }
      },
      items,
      totalPrice
    };
  }

  // ========== 维度1: 场景贴合度 (40分) ==========
  let fitnessScore = 0;
  const maxFitness = 40;

  // CPU 贴合度 (15分)
  if (cpuPart) {
    if (cpuPart.suitableFor.includes(scenarioId)) {
      // 按性能档次给分
      const tierScore: Record<string, number> = { entry: 5, mid: 10, high: 13, flagship: 15 };
      fitnessScore += tierScore[cpuPart.tier] ?? 10;
      items.push({
        level: "success",
        message: `CPU ${cpuPart.fullName} 适合 ${scenario.title} 场景`
      });
    } else {
      items.push({
        level: "warning",
        message: `CPU ${cpuPart.fullName} 不太适合 ${scenario.title} 场景，建议选择更匹配的型号`
      });
    }
  }

  // GPU 贴合度 (15分)
  if (gpuPart) {
    if (gpuPart.suitableFor.includes(scenarioId)) {
      const tierScore: Record<string, number> = { entry: 5, mid: 10, high: 13, flagship: 15 };
      fitnessScore += tierScore[gpuPart.tier] ?? 10;
      items.push({
        level: "success",
        message: `显卡 ${gpuPart.fullName} 适合 ${scenario.title} 场景`
      });
    } else {
      items.push({
        level: "warning",
        message: `显卡 ${gpuPart.fullName} 不太适合 ${scenario.title} 场景，建议选择更匹配的型号`
      });
    }
  }

  // 内存贴合度 (5分)
  if (ramPart) {
    if (ramPart.suitableFor.includes(scenarioId)) {
      const tierScore: Record<string, number> = { entry: 1, mid: 3, high: 4, flagship: 5 };
      fitnessScore += tierScore[ramPart.tier] ?? 3;
      items.push({
        level: "success",
        message: `内存 ${ramPart.fullName} 容量满足需求`
      });
    } else {
      items.push({
        level: "warning",
        message: `内存容量 ${ramPart.fullName} 可能不足，建议升级`
      });
    }
  }

  // 硬盘贴合度 (5分)
  if (storagePart) {
    if (storagePart.suitableFor.includes(scenarioId)) {
      const tierScore: Record<string, number> = { entry: 2, mid: 3, high: 4, flagship: 5 };
      fitnessScore += tierScore[storagePart.tier] ?? 3;
      items.push({
        level: "success",
        message: `硬盘 ${storagePart.fullName} 容量满足需求`
      });
    } else {
      items.push({
        level: "warning",
        message: `硬盘容量 ${storagePart.fullName} 可能不足，建议升级`
      });
    }
  }

  // ========== 维度2: 性能均衡度 (30分) ==========
  let balanceScore = 0;
  const maxBalance = 30;

  if (cpuPart && gpuPart) {
    const cpuScore = cpuPart.performanceScore;
    const gpuScore = gpuPart.performanceScore;
    const diff = Math.abs(cpuScore - gpuScore);

    if (diff <= BOTTLENECK_THRESHOLD) {
      // CPU 与 GPU 档次匹配
      balanceScore = 30;
      items.push({
        level: "success",
        message: `CPU 与 GPU 性能均衡，无明显瓶颈`
      });
    } else if (cpuScore > gpuScore) {
      // CPU 档次高于 GPU
      const penalty = Math.min(15, Math.floor(diff / 5) * 3);
      balanceScore = Math.max(0, 30 - penalty);
      items.push({
        level: "warning",
        message: `CPU (${cpuPart.performanceScore}分) 档次高于 GPU (${gpuPart.performanceScore}分)，可能无法完全发挥 CPU 性能`
      });
    } else {
      // GPU 档次高于 CPU（GPU 瓶颈）
      const penalty = Math.min(20, Math.floor(diff / 5) * 4);
      balanceScore = Math.max(0, 30 - penalty);
      items.push({
        level: "warning",
        message: `GPU (${gpuPart.performanceScore}分) 档次高于 CPU (${cpuPart.performanceScore}分)，可能存在 GPU 瓶颈`
      });
    }
  } else {
    balanceScore = 15;
    items.push({
      level: "warning",
      message: "缺少 CPU 或 GPU 数据，无法评估性能均衡度"
    });
  }

  // ========== 维度3: 性价比 (20分) ==========
  let valueScore = 0;
  const maxValue = 20;

  if (cpuPart && gpuPart) {
    const avgPerf = (cpuPart.performanceScore + gpuPart.performanceScore) / 2;
    // 性价比 = 平均性能 / 总价 * 系数
    const valueRatio = totalPrice > 0 ? avgPerf / totalPrice : 0;

    // 根据不同价位段给分
    if (totalPrice <= 5000) {
      // 入门配置：看重性价比
      valueScore = valueRatio > 0.015 ? 20 : valueRatio > 0.01 ? 15 : 10;
    } else if (totalPrice <= 10000) {
      // 中端配置
      valueScore = valueRatio > 0.01 ? 18 : valueRatio > 0.007 ? 14 : 8;
    } else if (totalPrice <= 20000) {
      // 高端配置
      valueScore = valueRatio > 0.006 ? 16 : valueRatio > 0.004 ? 12 : 6;
    } else {
      // 旗舰配置
      valueScore = valueRatio > 0.004 ? 14 : 10;
    }

    if (valueScore >= 16) {
      items.push({
        level: "success",
        message: `配置性价比优秀，总价 ¥${totalPrice.toLocaleString()}`
      });
    } else if (valueScore >= 10) {
      items.push({
        level: "success",
        message: `配置性价比较合理，总价 ¥${totalPrice.toLocaleString()}`
      });
    } else {
      items.push({
        level: "warning",
        message: `总价 ¥${totalPrice.toLocaleString()}，性价比一般，可考虑调整部分部件`
      });
    }
  } else {
    valueScore = 10;
    items.push({
      level: "warning",
      message: "缺少 CPU 或 GPU 数据，无法评估性价比"
    });
  }

  // ========== 维度4: 电源匹配度 (10分) ==========
  let powerScore = 0;
  const maxPower = 10;
  const labels: Record<string, string> = {
    cpu: "CPU", motherboard: "主板", gpu: "显卡", ram: "内存", storage: "硬盘", psu: "电源"
  };

  if (psuPart && cpuPart && gpuPart) {
    const cpuTdp = cpuPart.tdp ?? 125;
    const gpuTdp = gpuPart.tdp ?? 200;
    // 整机预估功耗 ≈ CPU TDP + GPU TDP + 100W（其他部件）
    const estimatedLoad = cpuTdp + gpuTdp + 100;
    // 电源额定功率
    const psuMatch = psuPart.fullName.match(/(\d+)W/);
    const psuWatt = psuMatch ? parseInt(psuMatch[1]) : 0;

    if (psuWatt === 0) {
      powerScore = 5;
      items.push({
        level: "warning",
        message: "无法解析电源额定功率，请确认电源规格"
      });
    } else if (psuWatt >= estimatedLoad * 1.3) {
      // 电源余量充足（30% 以上余量）
      powerScore = 10;
      items.push({
        level: "success",
        message: `电源 ${psuWatt}W 功率充足，预估负载 ${estimatedLoad}W，余量 ${Math.round((psuWatt - estimatedLoad) / estimatedLoad * 100)}%`
      });
    } else if (psuWatt >= estimatedLoad * 1.15) {
      // 电源余量达标（15% 以上）
      powerScore = 7;
      items.push({
        level: "success",
        message: `电源 ${psuWatt}W 满足需求，预估负载 ${estimatedLoad}W`
      });
    } else if (psuWatt >= estimatedLoad) {
      // 刚好够用
      powerScore = 5;
      items.push({
        level: "warning",
        message: `电源 ${psuWatt}W 刚好满足预估负载 ${estimatedLoad}W，建议升级更大功率电源以确保稳定性`
      });
    } else {
      // 功率不足
      powerScore = 0;
      items.push({
        level: "error",
        message: `电源 ${psuWatt}W 功率不足！预估负载已达 ${estimatedLoad}W，请立即更换更大功率电源`
      });
    }
  } else {
    powerScore = 3;
    items.push({
      level: "warning",
      message: "缺少电源/CPU/GPU 数据，无法评估电源匹配度"
    });
  }

  // ========== 综合评分 ==========
  const totalScore = Math.min(100, Math.round(fitnessScore + balanceScore + valueScore + powerScore));

  return {
    totalScore,
    dimensions: {
      fitness: { score: fitnessScore, max: maxFitness, label: "场景贴合度" },
      balance: { score: balanceScore, max: maxBalance, label: "性能均衡" },
      value: { score: valueScore, max: maxValue, label: "性价比" },
      power: { score: powerScore, max: maxPower, label: "电源匹配" }
    },
    items,
    totalPrice
  };
}