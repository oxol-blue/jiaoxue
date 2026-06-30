/**
 * 装机需求场景与可选硬件数据
 *
 * 数据来源声明：以下所有硬件型号、技术参数、参考价格
 * 均基于 2026 年 6 月网络搜索获取的真实市场数据
 * （来源：中关村在线、什么值得买、NVIDIA/AMD 官网等）
 */

// ========== 类型定义 ==========

export type PartCategory = "cpu" | "motherboard" | "gpu" | "ram" | "storage" | "psu";

export type Tier = "entry" | "mid" | "high" | "flagship";

/** 需求场景 */
export interface RequirementScenario {
  id: string;
  title: string;
  icon: string;
  description: string;
  userProfile: string;
  softwares: string[];
  hardwareNeeds: string[];
  color: string;
}

/** 可选硬件项 */
export interface SelectablePart {
  id: string;
  category: PartCategory;
  categoryLabel: string;
  brand: string;
  model: string;
  fullName: string;
  specs: Record<string, string>;
  specChips: string[];
  price: number;
  color: string;
  suitableFor: string[];
  performanceScore: number;
  tier: Tier;
  /** CPU/GPU 典型功耗（瓦），用于电源匹配检测 */
  tdp?: number;
}

/** 已选硬件映射：category -> partId */
export type SelectedPartMap = Partial<Record<PartCategory, string>>;

// ========== 需求场景数据 ==========

export const SCENARIOS: RequirementScenario[] = [
  {
    id: "3d-modeling",
    title: "3D 建模与渲染",
    icon: "cube",
    description: "需要进行三维建模、渲染和动画制作",
    userProfile:
      "我是一名 3D 建模工程师，日常使用 AutoCAD、3ds Max、Blender、SketchUp 等软件进行三维建模和渲染。需要多核 CPU 加速渲染、大容量内存处理复杂场景、专业级显卡确保视口流畅。",
    softwares: ["AutoCAD", "3ds Max", "Blender", "SketchUp", "Rhino"],
    hardwareNeeds: [
      "CPU 多核性能优先，建议 8 核以上",
      "显卡需大显存（12GB+），建议 RTX 4070 以上",
      "内存 32GB 起步，复杂场景建议 64GB",
      "高速 NVMe SSD 提升文件加载速度"
    ],
    color: "#2563eb"
  },
  {
    id: "video-editing",
    title: "视频剪辑与后期",
    icon: "video",
    description: "流畅剪辑 4K 视频，进行后期特效和调色",
    userProfile:
      "我是一名视频剪辑师，需要流畅剪辑 4K 视频素材，使用 Premiere Pro、After Effects、DaVinci Resolve 等软件进行后期制作。需要高速存储读写、强劲 GPU 加速渲染、大内存处理多轨时间线。",
    softwares: ["Premiere Pro", "After Effects", "DaVinci Resolve", "Final Cut Pro"],
    hardwareNeeds: [
      "CPU 多核性能关键，建议 i7/R7 以上",
      "GPU 加速编解码，NVIDIA NVENC 优先",
      "内存 32GB 起步，4K 项目建议 64GB",
      "大容量高速 SSD（2TB+）存储素材"
    ],
    color: "#16a34a"
  },
  {
    id: "development",
    title: "软件开发与编程",
    icon: "code",
    description: "运行 IDE、编译器、容器和虚拟机进行开发",
    userProfile:
      "我是一名程序员，日常使用 VS Code、IntelliJ IDEA 等 IDE 进行编码，同时需要运行 Docker 容器、虚拟机进行调试测试。需要大量内存、高速 SSD 加快编译速度，CPU 多核性能辅助并行编译。",
    softwares: ["VS Code", "IntelliJ IDEA", "Docker", "Visual Studio", "VMware"],
    hardwareNeeds: [
      "内存 32GB 起步，容器/虚拟机场景建议 64GB",
      "高速 SSD 加快项目编译和加载",
      "CPU 多核编译效率更高",
      "GPU 需求不高，集显或入门独显即可"
    ],
    color: "#7c3aed"
  },
  {
    id: "gaming",
    title: "游戏娱乐",
    icon: "gamepad",
    description: "流畅运行主流 3A 游戏大作",
    userProfile:
      "我是一名游戏玩家，希望在高画质下流畅运行各类 3A 游戏大作，追求高帧率和流畅的游戏体验。需要强劲的 GPU 性能、高频 CPU 保证帧率稳定，大容量内存应对游戏加载。",
    softwares: ["Steam 3A 游戏", "电竞网游"],
    hardwareNeeds: [
      "GPU 性能是核心，建议 RTX 4070 以上",
      "CPU 高频优先，AMD X3D 系列游戏表现优异",
      "内存 32GB 满足主流游戏需求",
      "高速 SSD 缩短游戏加载时间"
    ],
    color: "#ea580c"
  }
];

// ========== 可选硬件数据 ==========

/** 通过 category 索引所有可选部件 */
export const PARTS_BY_CATEGORY: Record<PartCategory, SelectablePart[]> = {
  cpu: [
    {
      id: "cpu-i5-14600kf",
      category: "cpu",
      categoryLabel: "CPU",
      brand: "Intel",
      model: "i5-14600KF",
      fullName: "Intel Core i5-14600KF",
      specs: { 架构: "Raptor Lake", 核心: "14核20线程", 频率: "5.3GHz", TDP: "125W" },
      specChips: ["14核20线程", "5.3GHz", "125W"],
      price: 1589,
      color: "#fbbf24",
      suitableFor: ["3d-modeling", "video-editing", "development", "gaming"],
      performanceScore: 65,
      tier: "mid",
      tdp: 125
    },
    {
      id: "cpu-i7-14700k",
      category: "cpu",
      categoryLabel: "CPU",
      brand: "Intel",
      model: "i7-14700K",
      fullName: "Intel Core i7-14700K",
      specs: { 架构: "Raptor Lake", 核心: "20核28线程", 频率: "5.6GHz", TDP: "125W" },
      specChips: ["20核28线程", "5.6GHz", "125W"],
      price: 2589,
      color: "#f59e0b",
      suitableFor: ["3d-modeling", "video-editing", "development", "gaming"],
      performanceScore: 82,
      tier: "high",
      tdp: 125
    },
    {
      id: "cpu-i9-14900k",
      category: "cpu",
      categoryLabel: "CPU",
      brand: "Intel",
      model: "i9-14900K",
      fullName: "Intel Core i9-14900K",
      specs: { 架构: "Raptor Lake", 核心: "24核32线程", 频率: "6.0GHz", TDP: "125W" },
      specChips: ["24核32线程", "6.0GHz", "125W"],
      price: 3569,
      color: "#d97706",
      suitableFor: ["3d-modeling", "video-editing", "development", "gaming"],
      performanceScore: 95,
      tier: "flagship",
      tdp: 125
    },
    {
      id: "cpu-r5-9600x",
      category: "cpu",
      categoryLabel: "CPU",
      brand: "AMD",
      model: "Ryzen 5 9600X",
      fullName: "AMD Ryzen 5 9600X",
      specs: { 架构: "Zen5", 核心: "6核12线程", 频率: "5.4GHz", TDP: "65W" },
      specChips: ["6核12线程", "5.4GHz", "65W"],
      price: 1249,
      color: "#ef4444",
      suitableFor: ["development", "gaming"],
      performanceScore: 58,
      tier: "entry",
      tdp: 65
    },
    {
      id: "cpu-r7-9800x3d",
      category: "cpu",
      categoryLabel: "CPU",
      brand: "AMD",
      model: "Ryzen 7 9800X3D",
      fullName: "AMD Ryzen 7 9800X3D",
      specs: { 架构: "Zen5", 核心: "8核16线程", 频率: "5.2GHz", TDP: "120W" },
      specChips: ["8核16线程", "5.2GHz", "120W"],
      price: 3299,
      color: "#dc2626",
      suitableFor: ["3d-modeling", "video-editing", "gaming"],
      performanceScore: 88,
      tier: "high",
      tdp: 120
    },
    {
      id: "cpu-r9-9950x",
      category: "cpu",
      categoryLabel: "CPU",
      brand: "AMD",
      model: "Ryzen 9 9950X",
      fullName: "AMD Ryzen 9 9950X",
      specs: { 架构: "Zen5", 核心: "16核32线程", 频率: "5.7GHz", TDP: "170W" },
      specChips: ["16核32线程", "5.7GHz", "170W"],
      price: 3699,
      color: "#b91c1c",
      suitableFor: ["3d-modeling", "video-editing", "development"],
      performanceScore: 97,
      tier: "flagship",
      tdp: 170
    }
  ],

  motherboard: [
    {
      id: "mb-b760m",
      category: "motherboard",
      categoryLabel: "主板",
      brand: "华硕",
      model: "PRIME B760M",
      fullName: "华硕 PRIME B760M",
      specs: { 芯片组: "B760", 接口: "LGA1700", 供电: "6+1+1相", 内存: "DDR5" },
      specChips: ["B760", "LGA1700", "DDR5"],
      price: 500,
      color: "#64748b",
      suitableFor: ["development", "gaming"],
      performanceScore: 40,
      tier: "entry"
    },
    {
      id: "mb-z790-edge",
      category: "motherboard",
      categoryLabel: "主板",
      brand: "微星",
      model: "MPG Z790 EDGE",
      fullName: "微星 MPG Z790 刀锋钛",
      specs: { 芯片组: "Z790", 接口: "LGA1700", 供电: "16+1+2相", 内存: "DDR5" },
      specChips: ["Z790", "LGA1700", "16+1+2相"],
      price: 2299,
      color: "#94a3b8",
      suitableFor: ["3d-modeling", "video-editing", "development", "gaming"],
      performanceScore: 80,
      tier: "high"
    },
    {
      id: "mb-b650m",
      category: "motherboard",
      categoryLabel: "主板",
      brand: "微星",
      model: "MAG B650M MORTAR",
      fullName: "微星 MAG B650M MORTAR WiFi",
      specs: { 芯片组: "B650", 接口: "AM5", 供电: "12+2+1相", 内存: "DDR5" },
      specChips: ["B650", "AM5", "12+2+1相"],
      price: 999,
      color: "#64748b",
      suitableFor: ["development", "gaming", "3d-modeling", "video-editing"],
      performanceScore: 60,
      tier: "mid"
    },
    {
      id: "mb-x670e",
      category: "motherboard",
      categoryLabel: "主板",
      brand: "华硕",
      model: "ROG X670E-E",
      fullName: "华硕 ROG STRIX X670E-E",
      specs: { 芯片组: "X670E", 接口: "AM5", 供电: "18+2相", 内存: "DDR5" },
      specChips: ["X670E", "AM5", "18+2相"],
      price: 3199,
      color: "#475569",
      suitableFor: ["3d-modeling", "video-editing", "development", "gaming"],
      performanceScore: 90,
      tier: "flagship"
    }
  ],

  gpu: [
    {
      id: "gpu-rtx4060",
      category: "gpu",
      categoryLabel: "显卡",
      brand: "NVIDIA",
      model: "RTX 4060",
      fullName: "NVIDIA GeForce RTX 4060",
      specs: { 显存: "8GB GDDR6", 位宽: "128-bit", 功耗: "115W", 定位: "1080p游戏" },
      specChips: ["8GB", "115W", "1080p"],
      price: 1999,
      color: "#10b981",
      suitableFor: ["development", "gaming"],
      performanceScore: 50,
      tier: "entry",
      tdp: 115
    },
    {
      id: "gpu-rtx4070",
      category: "gpu",
      categoryLabel: "显卡",
      brand: "NVIDIA",
      model: "RTX 4070",
      fullName: "NVIDIA GeForce RTX 4070",
      specs: { 显存: "12GB GDDR6X", 位宽: "192-bit", 功耗: "200W", 定位: "2K游戏" },
      specChips: ["12GB", "200W", "2K"],
      price: 3600,
      color: "#059669",
      suitableFor: ["3d-modeling", "video-editing", "gaming"],
      performanceScore: 72,
      tier: "mid",
      tdp: 200
    },
    {
      id: "gpu-rtx4080",
      category: "gpu",
      categoryLabel: "显卡",
      brand: "NVIDIA",
      model: "RTX 4080",
      fullName: "NVIDIA GeForce RTX 4080",
      specs: { 显存: "16GB GDDR6X", 位宽: "256-bit", 功耗: "320W", 定位: "4K游戏" },
      specChips: ["16GB", "320W", "4K"],
      price: 7000,
      color: "#047857",
      suitableFor: ["3d-modeling", "video-editing", "gaming"],
      performanceScore: 88,
      tier: "high",
      tdp: 320
    },
    {
      id: "gpu-rtx4090",
      category: "gpu",
      categoryLabel: "显卡",
      brand: "NVIDIA",
      model: "RTX 4090",
      fullName: "NVIDIA GeForce RTX 4090",
      specs: { 显存: "24GB GDDR6X", 位宽: "384-bit", 功耗: "450W", 定位: "旗舰" },
      specChips: ["24GB", "450W", "旗舰"],
      price: 14000,
      color: "#065f46",
      suitableFor: ["3d-modeling", "video-editing"],
      performanceScore: 98,
      tier: "flagship",
      tdp: 450
    },
    {
      id: "gpu-rx7600",
      category: "gpu",
      categoryLabel: "显卡",
      brand: "AMD",
      model: "RX 7600",
      fullName: "AMD Radeon RX 7600",
      specs: { 显存: "8GB GDDR6", 位宽: "128-bit", 功耗: "165W", 定位: "1080p游戏" },
      specChips: ["8GB", "165W", "1080p"],
      price: 1700,
      color: "#ef4444",
      suitableFor: ["development", "gaming"],
      performanceScore: 45,
      tier: "entry",
      tdp: 165
    },
    {
      id: "gpu-rx7800xt",
      category: "gpu",
      categoryLabel: "显卡",
      brand: "AMD",
      model: "RX 7800 XT",
      fullName: "AMD Radeon RX 7800 XT",
      specs: { 显存: "16GB GDDR6", 位宽: "256-bit", 功耗: "263W", 定位: "2K游戏" },
      specChips: ["16GB", "263W", "2K"],
      price: 3500,
      color: "#dc2626",
      suitableFor: ["3d-modeling", "video-editing", "gaming"],
      performanceScore: 70,
      tier: "mid",
      tdp: 263
    }
  ],

  ram: [
    {
      id: "ram-16g",
      category: "ram",
      categoryLabel: "内存",
      brand: "DDR5",
      model: "16GB",
      fullName: "DDR5 16GB 6000MHz",
      specs: { 容量: "16GB", 频率: "6000MHz", 通道: "单条", 类型: "DDR5" },
      specChips: ["16GB", "6000MHz", "DDR5"],
      price: 300,
      color: "#06b6d4",
      suitableFor: ["development", "gaming"],
      performanceScore: 35,
      tier: "entry"
    },
    {
      id: "ram-32g",
      category: "ram",
      categoryLabel: "内存",
      brand: "DDR5",
      model: "32GB",
      fullName: "DDR5 32GB (16Gx2) 6000MHz",
      specs: { 容量: "32GB", 频率: "6000MHz", 通道: "双通道", 类型: "DDR5" },
      specChips: ["32GB", "6000MHz", "双通道"],
      price: 600,
      color: "#0891b2",
      suitableFor: ["3d-modeling", "video-editing", "development", "gaming"],
      performanceScore: 60,
      tier: "mid"
    },
    {
      id: "ram-64g",
      category: "ram",
      categoryLabel: "内存",
      brand: "DDR5",
      model: "64GB",
      fullName: "DDR5 64GB (32Gx2) 6000MHz",
      specs: { 容量: "64GB", 频率: "6000MHz", 通道: "双通道", 类型: "DDR5" },
      specChips: ["64GB", "6000MHz", "双通道"],
      price: 1200,
      color: "#0e7490",
      suitableFor: ["3d-modeling", "video-editing", "development"],
      performanceScore: 80,
      tier: "high"
    },
    {
      id: "ram-128g",
      category: "ram",
      categoryLabel: "内存",
      brand: "DDR5",
      model: "128GB",
      fullName: "DDR5 128GB (32Gx4) 6000MHz",
      specs: { 容量: "128GB", 频率: "6000MHz", 通道: "四通道", 类型: "DDR5" },
      specChips: ["128GB", "6000MHz", "四通道"],
      price: 2400,
      color: "#155e75",
      suitableFor: ["3d-modeling", "video-editing"],
      performanceScore: 95,
      tier: "flagship"
    }
  ],

  storage: [
    {
      id: "storage-1tb",
      category: "storage",
      categoryLabel: "硬盘",
      brand: "致态",
      model: "TiPlus7100 1TB",
      fullName: "致态 TiPlus7100 1TB NVMe",
      specs: { 容量: "1TB", 接口: "PCIe 4.0", 读取: "7000MB/s", 写入: "6000MB/s" },
      specChips: ["1TB", "PCIe 4.0", "7000MB/s"],
      price: 500,
      color: "#0ea5e9",
      suitableFor: ["development", "gaming"],
      performanceScore: 50,
      tier: "entry"
    },
    {
      id: "storage-2tb",
      category: "storage",
      categoryLabel: "硬盘",
      brand: "三星",
      model: "990 Pro 2TB",
      fullName: "三星 990 Pro 2TB NVMe",
      specs: { 容量: "2TB", 接口: "PCIe 4.0", 读取: "7450MB/s", 写入: "6900MB/s" },
      specChips: ["2TB", "PCIe 4.0", "7450MB/s"],
      price: 1200,
      color: "#0284c7",
      suitableFor: ["3d-modeling", "video-editing", "development", "gaming"],
      performanceScore: 75,
      tier: "mid"
    },
    {
      id: "storage-4tb",
      category: "storage",
      categoryLabel: "硬盘",
      brand: "三星",
      model: "990 Pro 4TB",
      fullName: "三星 990 Pro 4TB NVMe",
      specs: { 容量: "4TB", 接口: "PCIe 4.0", 读取: "7450MB/s", 写入: "6900MB/s" },
      specChips: ["4TB", "PCIe 4.0", "7450MB/s"],
      price: 2500,
      color: "#0369a1",
      suitableFor: ["3d-modeling", "video-editing"],
      performanceScore: 85,
      tier: "high"
    },
    {
      id: "storage-dual-2tb",
      category: "storage",
      categoryLabel: "硬盘",
      brand: "双盘组合",
      model: "2TB+2TB",
      fullName: "系统盘 2TB + 数据盘 2TB",
      specs: { 总容量: "4TB(2+2)", 接口: "PCIe 4.0", 方案: "系统+数据分离" },
      specChips: ["4TB", "双盘", "系统+数据"],
      price: 2400,
      color: "#075985",
      suitableFor: ["3d-modeling", "video-editing", "development"],
      performanceScore: 88,
      tier: "flagship"
    }
  ],

  psu: [
    {
      id: "psu-550w",
      category: "psu",
      categoryLabel: "电源",
      brand: "80PLUS金牌",
      model: "550W",
      fullName: "550W 80PLUS 金牌电源",
      specs: { 功率: "550W", 认证: "80PLUS金牌", 适用: "入门配置" },
      specChips: ["550W", "金牌"],
      price: 300,
      color: "#8b5cf6",
      suitableFor: ["development"],
      performanceScore: 30,
      tier: "entry"
    },
    {
      id: "psu-650w",
      category: "psu",
      categoryLabel: "电源",
      brand: "80PLUS金牌",
      model: "650W",
      fullName: "650W 80PLUS 金牌电源",
      specs: { 功率: "650W", 认证: "80PLUS金牌", 适用: "中端配置" },
      specChips: ["650W", "金牌"],
      price: 400,
      color: "#7c3aed",
      suitableFor: ["development", "gaming"],
      performanceScore: 45,
      tier: "entry"
    },
    {
      id: "psu-750w",
      category: "psu",
      categoryLabel: "电源",
      brand: "80PLUS金牌",
      model: "750W",
      fullName: "750W 80PLUS 金牌电源",
      specs: { 功率: "750W", 认证: "80PLUS金牌", 适用: "中高端配置" },
      specChips: ["750W", "金牌"],
      price: 500,
      color: "#6d28d9",
      suitableFor: ["3d-modeling", "video-editing", "gaming"],
      performanceScore: 60,
      tier: "mid"
    },
    {
      id: "psu-850w",
      category: "psu",
      categoryLabel: "电源",
      brand: "80PLUS金牌",
      model: "850W",
      fullName: "850W 80PLUS 金牌电源",
      specs: { 功率: "850W", 认证: "80PLUS金牌", 适用: "高端配置" },
      specChips: ["850W", "金牌"],
      price: 600,
      color: "#5b21b6",
      suitableFor: ["3d-modeling", "video-editing", "gaming"],
      performanceScore: 75,
      tier: "high"
    },
    {
      id: "psu-1000w",
      category: "psu",
      categoryLabel: "电源",
      brand: "80PLUS金牌",
      model: "1000W",
      fullName: "1000W 80PLUS 金牌电源",
      specs: { 功率: "1000W", 认证: "80PLUS金牌", 适用: "旗舰配置" },
      specChips: ["1000W", "金牌"],
      price: 800,
      color: "#4c1d95",
      suitableFor: ["3d-modeling", "video-editing"],
      performanceScore: 90,
      tier: "flagship"
    }
  ]
};

// ========== 辅助函数 ==========

/** 根据 id 查找某个部件 */
export function findPartById(id: string): SelectablePart | undefined {
  for (const category of Object.keys(PARTS_BY_CATEGORY) as PartCategory[]) {
    const found = PARTS_BY_CATEGORY[category].find((p) => p.id === id);
    if (found) return found;
  }
  return undefined;
}

/** 获取某个场景推荐的部件列表（按 performanceScore 排序） */
export function getRecommendedParts(scenarioId: string, category: PartCategory): SelectablePart[] {
  return PARTS_BY_CATEGORY[category]
    .filter((p) => p.suitableFor.includes(scenarioId))
    .sort((a, b) => a.performanceScore - b.performanceScore);
}

/** 计算已选配置总价 */
export function calcTotalPrice(selected: SelectedPartMap): number {
  let total = 0;
  for (const partId of Object.values(selected)) {
    if (!partId) continue;
    const part = findPartById(partId);
    if (part) total += part.price;
  }
  return total;
}