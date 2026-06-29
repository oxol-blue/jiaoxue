export interface KnowledgeSection {
  type: "heading" | "paragraph" | "list" | "warning" | "tip";
  content?: string;
  items?: string[];
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  subtitle: string;
  sections: KnowledgeSection[];
}

export const cpuKnowledge: KnowledgeDoc = {
  id: "cpu",
  title: "中央处理器 CPU",
  subtitle: "计算机的大脑 · LGA1700 插槽",
  sections: [
    { type: "heading", content: "主要作用" },
    {
      type: "paragraph",
      content: "CPU（Central Processing Unit）负责解释计算机指令并处理数据，是整个系统的运算与控制核心。现代 CPU 集成了数十亿个晶体管，主频可达 5GHz 以上。"
    },
    {
      type: "heading",
      content: "安装注意事项"
    },
    {
      type: "list",
      items: [
        "主板插槽（Socket）边有塑料保护盖，安装前需取下。",
        "CPU 边缘的金三角 ▲ 标记需与插槽金三角对齐。",
        "针脚（LGA）极脆弱，安装时不要触碰触点。",
        "安装后压下金属压杆，听到'咔哒'一声即固定到位。"
      ]
    },
    {
      type: "warning",
      content: "若 CPU 无法顺利放入插槽，请重新检查方向，切勿强行按压，避免弯针。"
    },
    {
      type: "heading",
      content: "常见误区"
    },
    {
      type: "list",
      items: [
        "认为 CPU 越贵性能越好——实际还需看架构、核心数与功耗墙。",
        "忽略散热器安装——CPU 无散热保护，几分钟即可能过热降频甚至烧毁。"
      ]
    },
    {
      type: "tip",
      content: "教学口诀：'金三角对金三角，平放落下不施压'。"
    }
  ]
};

export const memoryKnowledge: KnowledgeDoc = {
  id: "memory",
  title: "内存条 DDR5",
  subtitle: "临时工作区 · 16GB × 6000MHz",
  sections: [
    { type: "heading", content: "主要作用" },
    {
      type: "paragraph",
      content: "内存（RAM）用于临时存放 CPU 即将处理的数据与指令，速度远高于硬盘，但断电后数据丢失。容量越大、频率越高，多任务与游戏体验越好。"
    },
    {
      type: "heading",
      content: "安装注意事项"
    },
    {
      type: "list",
      items: [
        "DDR4/DDR5 不可混用，插槽缺口位置不同。",
        "主板支持双通道时，建议优先插 2/4 槽（间隔插入），性能更优。",
        "内存条两端需同时按下，听到'咔咔'两声，卡扣自动锁紧。",
        "马甲较高的内存需注意与 CPU 散热器是否冲突。"
      ]
    },
    {
      type: "warning",
      content: "内存方向反了会插不进去，请勿使用蛮力。"
    },
    {
      type: "heading",
      content: "常见误区"
    },
    {
      type: "list",
      items: [
        "认为容量越大越好——主板最大支持容量有限（看主板手册）。",
        "频率越高的内存一定越快——需 CPU 与主板同时支持该频率。"
      ]
    },
    {
      type: "tip",
      content: "教学口诀：'看缺口、对准槽、两端同步压'。"
    }
  ]
};

export const storageKnowledge: KnowledgeDoc = {
  id: "storage",
  title: "M.2 NVMe 固态硬盘",
  subtitle: "PCIe 4.0 × 1TB",
  sections: [
    { type: "heading", content: "主要作用" },
    {
      type: "paragraph",
      content: "SSD（Solid State Drive）使用 NAND 闪存存储数据。M.2 NVMe 走 PCIe 通道，顺序读取可达 7000MB/s，是机械硬盘的 20 倍以上。"
    },
    {
      type: "heading",
      content: "安装注意事项"
    },
    {
      type: "list",
      items: [
        "区分 M.2 长度：2230/2242/2260/2280，最常见 2280（22mm 宽，80mm 长）。",
        "主板 M.2 插槽分 SATA 与 NVMe 协议，购买前需确认主板支持。",
        "插入 M.2 后尾部需拧入 2.5mm 铜柱螺丝固定（一般主板附赠）。",
        "高性能 SSD 建议加装散热片，长时间高负载会因过热降速。"
      ]
    },
    {
      type: "warning",
      content: "M.2 接口方向反了插不进去，请勿强行按压。"
    },
    {
      type: "heading",
      content: "常见误区"
    },
    {
      type: "list",
      items: [
        "认为 SSD 不会坏——闪存有写入寿命，重要数据仍需多盘备份。",
        "不分区直接当系统盘——建议至少分 2 个区（系统 + 数据）。"
      ]
    },
    {
      type: "tip",
      content: "教学口诀：'认准 NVMe、对准缺口、拧紧螺丝'。"
    }
  ]
};

export const gpuKnowledge: KnowledgeDoc = {
  id: "gpu",
  title: "独立显卡 RTX 4070",
  subtitle: "PCIe 4.0 ×16 · 12GB GDDR6X",
  sections: [
    { type: "heading", content: "主要作用" },
    {
      type: "paragraph",
      content: "GPU 负责图形渲染与并行计算。游戏、3D 建模、AI 推理、科学计算都依赖它。独立显卡拥有独立显存，渲染效率远高于 CPU 集显。"
    },
    {
      type: "heading",
      content: "安装注意事项"
    },
    {
      type: "list",
      items: [
        "显卡较重，插入后必须拧紧 IO 挡板螺丝。",
        "优先使用离 CPU 最近的 PCIe x16 槽（第一条）。",
        "金手指需完全插入插槽，听到'咔'声。",
        "电源需 8pin / 6pin 独立供电，功率按显卡 TDP 选择。"
      ]
    },
    {
      type: "warning",
      content: "高端显卡较重，长期使用建议搭配显卡支架，避免 PCB 弯曲。"
    },
    {
      type: "heading",
      content: "常见误区"
    },
    {
      type: "list",
      items: [
        "显存越大越好——显存频率与位宽同样影响带宽。",
        "忽略电源功率——功率不足会黑屏、重启甚至烧毁硬件。"
      ]
    },
    {
      type: "tip",
      content: "教学口诀：'先拆挡板、对准金手指、拧紧螺丝、接好供电'。"
    }
  ]
};

export const psuKnowledge: KnowledgeDoc = {
  id: "psu",
  title: "电源供应器 850W",
  subtitle: "80PLUS 金牌 · 全模组",
  sections: [
    { type: "heading", content: "主要作用" },
    {
      type: "paragraph",
      content: "电源（Power Supply Unit）将家用交流电（AC）转为直流电（DC），为各硬件稳定供电。功率与转换效率是关键指标。"
    },
    {
      type: "heading",
      content: "安装注意事项"
    },
    {
      type: "list",
      items: [
        "风扇朝向决定散热方向：下进风（机箱底部通风）/ 侧进风。",
        "全模组电源先在电源仓外把需要的线材接好，再装入机箱。",
        "24pin 主板供电、8pin CPU 供电、6+2pin 显卡供电必须接到位。",
        "80PLUS 认证等级：白牌 < 铜牌 < 银牌 < 金牌 < 白金牌 < 钛金牌。"
      ]
    },
    {
      type: "warning",
      content: "电源功率不足会导致系统重启、硬盘损坏，电源品牌比功率更重要。"
    },
    {
      type: "heading",
      content: "常见误区"
    },
    {
      type: "list",
      items: [
        "只看最大功率——实际看 12V 单路输出能力。",
        "金牌一定比铜牌好——效率提升有限，差价常 30% 以上。"
      ]
    },
    {
      type: "tip",
      content: "教学口诀：'先理线、再装机、大4pin 不强求'。"
    }
  ]
};

export const KNOWLEDGE_BY_ID: Record<string, KnowledgeDoc> = {
  cpu: cpuKnowledge,
  memory: memoryKnowledge,
  storage: storageKnowledge,
  gpu: gpuKnowledge,
  psu: psuKnowledge
};

export interface StepHint {
  title: string;
  tip: string;
}

/** 教学引导：每步简短操作提示（不打断流程） */
export const STEP_HINTS: Record<import("../components/three/types").PartKind, StepHint> = {
  cpu: {
    title: "安装 CPU",
    tip: "抬起压杆 → 金三角对齐插槽标记 → 轻放落下 → 压下压杆锁紧"
  },
  memory: {
    title: "安装内存条",
    tip: "对准缺口 → 两端同时均匀按压 → 听到'咔'声卡扣自动锁紧"
  },
  storage: {
    title: "安装 M.2 SSD",
    tip: "对准 M.2 插槽 → 30°斜插 → 按下尾部 → 拧紧 2.5mm 螺丝"
  },
  gpu: {
    title: "安装显卡",
    tip: "拆下机箱挡板 → 显卡金手指对准 PCIe x16 → 听到'咔'声 → 接好 8pin 供电"
  },
  psu: {
    title: "安装电源",
    tip: "风扇朝向决定风道 → 电源仓外先接好线 → 拧紧 4 颗螺丝"
  }
};

/** 错误放置的具体原因提示（key = 部件 kind → 错误插槽 kind → 提示文案） */
export const MISMATCH_HINTS: Record<string, Record<string, string>> = {
  cpu: {
    memory: "CPU 应安装到主板 LGA 插槽，不是 DIMM 内存槽",
    storage: "CPU 应安装到主板 LGA 插槽，不是 M.2 插槽",
    gpu: "CPU 应安装到主板 LGA 插槽，不是 PCIe 显卡槽",
    psu: "CPU 应安装到主板 LGA 插槽，不是电源仓"
  },
  memory: {
    cpu: "内存条应安装到主板 DIMM 槽，不是 CPU 插槽",
    storage: "内存条应安装到主板 DIMM 槽，不是 M.2 插槽",
    gpu: "内存条应安装到主板 DIMM 槽，不是 PCIe 显卡槽",
    psu: "内存条应安装到主板 DIMM 槽，不是电源仓"
  },
  storage: {
    cpu: "M.2 SSD 应安装到主板 M.2 插槽，不是 CPU 插槽",
    memory: "M.2 SSD 应安装到主板 M.2 插槽，不是 DIMM 内存槽",
    gpu: "M.2 SSD 应安装到主板 M.2 插槽，不是 PCIe 显卡槽",
    psu: "M.2 SSD 应安装到主板 M.2 插槽，不是电源仓"
  },
  gpu: {
    cpu: "显卡应安装到 PCIe x16 插槽，不是 CPU 插槽",
    memory: "显卡应安装到 PCIe x16 插槽，不是 DIMM 内存槽",
    storage: "显卡应安装到 PCIe x16 插槽，不是 M.2 插槽",
    psu: "显卡应安装到 PCIe x16 插槽，不是电源仓"
  },
  psu: {
    cpu: "电源应安装到机箱底部电源仓，不是 CPU 插槽",
    memory: "电源应安装到机箱底部电源仓，不是 DIMM 内存槽",
    storage: "电源应安装到机箱底部电源仓，不是 M.2 插槽",
    gpu: "电源应安装到机箱底部电源仓，不是 PCIe 显卡槽"
  }
};

/** 部件应该去的插槽 kind（用于显示建议） */
export const EXPECTED_SLOT: Record<import("../components/three/types").PartKind, string> = {
  cpu: "cpu",
  memory: "memory",
  storage: "storage",
  gpu: "gpu",
  psu: "psu"
};
