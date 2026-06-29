import { Injectable } from "@nestjs/common";

type FeedbackItem = { level: "success" | "warning" | "error"; message: string };
type ScoreResult = { score: number; feedback: FeedbackItem[] };

@Injectable()
export class ScoringService {
  score(type: string, answer: unknown, state: unknown): ScoreResult {
    if (type === "assembly") {
      return this.scoreAssembly(answer as AssemblyAnswer, state as AssemblyState);
    }
    if (type === "network") {
      return this.scoreNetwork(answer as NetworkAnswer, state as NetworkState);
    }
    return { score: 0, feedback: [{ level: "error", message: "未知任务类型" }] };
  }

  private scoreAssembly(answer: AssemblyAnswer, state: AssemblyState): ScoreResult {
    const feedback: FeedbackItem[] = [];
    let points = 0;
    const total = answer.requiredSlots.length + answer.requiredConnections.length;

    for (const slot of answer.requiredSlots) {
      const placed = state.parts?.find((part) => part.kind === slot.kind && part.slot === slot.slot);
      if (placed) {
        points += 1;
        feedback.push({ level: "success", message: `${slot.label}安装正确` });
      } else {
        feedback.push({ level: "error", message: `${slot.label}未安装到正确位置` });
      }
    }

    for (const connection of answer.requiredConnections) {
      const exists = state.connections?.some(
        (item) =>
          (item.from === connection.from && item.to === connection.to) ||
          (item.from === connection.to && item.to === connection.from)
      );
      if (exists) {
        points += 1;
        feedback.push({ level: "success", message: `${connection.label}连接正确` });
      } else {
        feedback.push({ level: "error", message: `${connection.label}未连接` });
      }
    }

    // 新手模式顺序校验：tutorialMode=true 且违反顺序则扣 20 分
    const order = state.installOrder ?? [];
    const expected = answer.installOrder ?? ["cpu", "memory", "storage", "gpu", "psu"];
    if (state.tutorialMode && order.length > 0) {
      const orderResult = this.checkInstallOrder(order, expected);
      if (!orderResult.ok) {
        points = Math.max(0, points - 2);
        feedback.push({
          level: orderResult.severity === "wrong" ? "error" : "warning",
          message: orderResult.message
        });
      } else {
        feedback.push({ level: "success", message: "装机顺序符合规范" });
      }
    }

    return this.finalize(points, total, feedback);
  }

  /**
   * 检查装机顺序：
   *  - 完全错乱（第一个就装错）→ severity=wrong，0 分
   *  - 局部错序 → severity=warn，扣 20 分（points 中已经扣 2）
   *  - 完全正确 → ok
   */
  private checkInstallOrder(
    actual: string[],
    expected: string[]
  ): { ok: boolean; severity: "warn" | "wrong"; message: string } {
    if (actual.length === 0) return { ok: true, severity: "warn", message: "" };
    // 取已装集合，过滤掉未在 expected 中的 kind（防御性）
    const expectedSet = new Set(expected);
    const seq = actual.filter((k) => expectedSet.has(k));
    if (seq.length === 0) return { ok: true, severity: "warn", message: "" };

    // 局部错序检测：找到第一个 expected 中的位置比对
    const expIdx = (k: string) => expected.indexOf(k);
    let firstWrong = -1;
    for (let i = 0; i < seq.length; i++) {
      if (expIdx(seq[i]) !== i) {
        firstWrong = i;
        break;
      }
    }
    if (firstWrong === -1) {
      return { ok: true, severity: "warn", message: "装机顺序符合规范" };
    }
    // 严重程度：第一个就错 → 完全错乱
    if (firstWrong === 0) {
      return {
        ok: false,
        severity: "wrong",
        message: `请按 ${expected.map((k) => this.kindLabel(k)).join(" → ")} 顺序安装，先安装「${this.kindLabel(expected[0])}」`
      };
    }
    return {
      ok: false,
      severity: "warn",
      message: `装机顺序有误：第 ${firstWrong + 1} 步应先安装「${this.kindLabel(expected[firstWrong])}」`
    };
  }

  private kindLabel(kind: string) {
    const map: Record<string, string> = {
      cpu: "CPU 处理器",
      memory: "内存条",
      storage: "M.2 固态硬盘",
      gpu: "独立显卡",
      psu: "电源"
    };
    return map[kind] ?? kind;
  }

  private scoreNetwork(answer: NetworkAnswer, state: NetworkState): ScoreResult {
    const feedback: FeedbackItem[] = [];
    let points = 0;
    const total = answer.requiredDevices.length + answer.requiredLinks.length + answer.requiredPings.length;

    for (const device of answer.requiredDevices) {
      const actual = state.devices?.find((item) => item.name === device.name);
      if (actual && actual.ip === device.ip && actual.gateway === device.gateway) {
        points += 1;
        feedback.push({ level: "success", message: `${device.name}地址配置正确` });
      } else {
        feedback.push({ level: "error", message: `${device.name}地址或网关配置错误` });
      }
    }

    for (const link of answer.requiredLinks) {
      const exists = state.links?.some(
        (item) =>
          (item.from === link.from && item.to === link.to) ||
          (item.from === link.to && item.to === link.from)
      );
      if (exists) {
        points += 1;
        feedback.push({ level: "success", message: `${link.label}连线正确` });
      } else {
        feedback.push({ level: "error", message: `${link.label}未连接` });
      }
    }

    for (const ping of answer.requiredPings) {
      if (this.canPing(state, ping.from, ping.to)) {
        points += 1;
        feedback.push({ level: "success", message: `${ping.from} 可以连通 ${ping.to}` });
      } else {
        feedback.push({ level: "error", message: `${ping.from} 无法连通 ${ping.to}` });
      }
    }

    return this.finalize(points, total, feedback);
  }

  private canPing(state: NetworkState, from: string, to: string) {
    const source = state.devices?.find((item) => item.name === from);
    const target = state.devices?.find((item) => item.name === to);
    if (!source?.ip || !target?.ip) {
      return false;
    }
    if (sameSubnet(source.ip, target.ip, source.mask || "255.255.255.0")) {
      return this.hasPath(state.links || [], from, to);
    }
    return Boolean(source.gateway && target.gateway && this.hasPath(state.links || [], from, to));
  }

  private hasPath(links: Array<{ from: string; to: string }>, from: string, to: string) {
    const seen = new Set<string>();
    const queue = [from];
    while (queue.length) {
      const current = queue.shift()!;
      if (current === to) {
        return true;
      }
      seen.add(current);
      for (const link of links) {
        const next = link.from === current ? link.to : link.to === current ? link.from : undefined;
        if (next && !seen.has(next)) {
          queue.push(next);
        }
      }
    }
    return false;
  }

  private finalize(points: number, total: number, feedback: FeedbackItem[]): ScoreResult {
    const score = total > 0 ? Math.round((points / total) * 100) : 0;
    if (score === 100) {
      feedback.unshift({ level: "success", message: "任务完成，所有关键项均正确" });
    } else {
      feedback.unshift({ level: "warning", message: `当前得分 ${score}，请根据提示修正` });
    }
    return { score, feedback };
  }
}

interface AssemblyAnswer {
  requiredSlots: Array<{ kind: string; slot: string; label: string }>;
  requiredConnections: Array<{ from: string; to: string; label: string }>;
  installOrder?: string[];
}

interface AssemblyState {
  parts?: Array<{ id: string; kind: string; slot?: string }>;
  connections?: Array<{ from: string; to: string }>;
  installOrder?: string[];
  tutorialMode?: boolean;
}

interface NetworkAnswer {
  requiredDevices: Array<{ name: string; ip: string; mask?: string; gateway?: string }>;
  requiredLinks: Array<{ from: string; to: string; label: string }>;
  requiredPings: Array<{ from: string; to: string }>;
}

interface NetworkState {
  devices?: Array<{ id: string; name: string; ip?: string; mask?: string; gateway?: string }>;
  links?: Array<{ from: string; to: string }>;
}

function sameSubnet(ipA: string, ipB: string, mask: string) {
  const a = toOctets(ipA);
  const b = toOctets(ipB);
  const m = toOctets(mask);
  if (!a || !b || !m) {
    return false;
  }
  return a.every((part, index) => (part & m[index]) === (b[index] & m[index]));
}

function toOctets(value: string) {
  const parts = value.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return undefined;
  }
  return parts;
}

