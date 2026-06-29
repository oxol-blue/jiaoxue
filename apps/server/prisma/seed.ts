import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.submission.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.classGroup.deleteMany();
  await prisma.task.deleteMany();
  await prisma.course.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("123456", 10);
  const teacher = await prisma.user.create({
    data: { name: "王老师", username: "teacher1", role: "teacher", passwordHash }
  });
  const student1 = await prisma.user.create({
    data: { name: "学生一", username: "student1", role: "student", passwordHash }
  });
  const student2 = await prisma.user.create({
    data: { name: "学生二", username: "student2", role: "student", passwordHash }
  });

  const course = await prisma.course.create({
    data: {
      name: "计算机组装与网络基础",
      description: "面向课堂演示和学生练习的模拟课程",
      teacherId: teacher.id,
      classGroups: { create: [{ name: "计科一班" }] }
    },
    include: { classGroups: true }
  });

  await prisma.enrollment.createMany({
    data: [
      { studentId: student1.id, courseId: course.id, classGroupId: course.classGroups[0].id },
      { studentId: student2.id, courseId: course.id, classGroupId: course.classGroups[0].id }
    ]
  });

  await prisma.asset.createMany({
    data: [
      asset("assembly", "主板", "核心部件", { kind: "motherboard", color: "#244b70" }),
      asset("assembly", "CPU", "核心部件", { kind: "cpu", color: "#d28b3c" }),
      asset("assembly", "内存", "核心部件", { kind: "memory", color: "#3d9b6d" }),
      asset("assembly", "硬盘", "存储设备", { kind: "storage", color: "#64748b" }),
      asset("assembly", "电源", "供电设备", { kind: "psu", color: "#334155" }),
      asset("assembly", "显卡", "扩展设备", { kind: "gpu", color: "#a855f7" }),
      asset("assembly", "显示器", "外设", { kind: "monitor", color: "#0f766e" }),
      asset("network", "PC", "终端设备", { kind: "pc", color: "#2563eb" }),
      asset("network", "交换机", "网络设备", { kind: "switch", color: "#16a34a" }),
      asset("network", "路由器", "网络设备", { kind: "router", color: "#dc2626" }),
      asset("network", "服务器", "终端设备", { kind: "server", color: "#7c3aed" })
    ]
  });

  await prisma.task.create({
    data: {
      title: "基础装机：完成能开机的主机",
      type: "assembly",
      mode: "practice",
      status: "published",
      courseId: course.id,
      configJson: JSON.stringify({
        slots: [
          { id: "cpu_slot", label: "CPU 插槽", kind: "cpu", x: 0, y: 0.08, z: 0.5, width: 0.9, height: 0.8, depth: 0.08 },
          { id: "memory_slot", label: "内存插槽", kind: "memory", x: 1.2, y: 0.08, z: 0.2, width: 1.4, height: 0.3, depth: 0.08 },
          { id: "storage_bay", label: "硬盘位", kind: "storage", x: 1.6, y: 0.08, z: -1.2, width: 1.2, height: 0.6, depth: 0.08 },
          { id: "psu_bay", label: "电源位", kind: "psu", x: -0.8, y: 0.08, z: -1.2, width: 1.2, height: 0.6, depth: 0.08 },
          { id: "pcie_slot", label: "显卡插槽", kind: "gpu", x: -0.6, y: 0.08, z: -0.3, width: 1.8, height: 0.3, depth: 0.08 }
        ]
      }),
      answerJson: JSON.stringify({
        requiredSlots: [
          { kind: "cpu", slot: "cpu_slot", label: "CPU" },
          { kind: "memory", slot: "memory_slot", label: "内存" },
          { kind: "storage", slot: "storage_bay", label: "硬盘" },
          { kind: "psu", slot: "psu_bay", label: "电源" },
          { kind: "gpu", slot: "pcie_slot", label: "显卡" }
        ],
        requiredConnections: [{ from: "psu", to: "motherboard", label: "主板供电" }],
        installOrder: ["cpu", "memory", "storage", "gpu", "psu"]
      }),
      scoreRuleJson: JSON.stringify({ total: 100 })
    }
  });

  await prisma.task.create({
    data: {
      title: "网络基础：同网段 PC 访问服务器",
      type: "network",
      mode: "practice",
      status: "published",
      courseId: course.id,
      configJson: JSON.stringify({
        hint: "拖入 PC、交换机、服务器，完成连线并配置同网段地址。"
      }),
      answerJson: JSON.stringify({
        requiredDevices: [
          { name: "PC-1", ip: "192.168.1.10", mask: "255.255.255.0", gateway: "192.168.1.1" },
          { name: "Server-1", ip: "192.168.1.20", mask: "255.255.255.0", gateway: "192.168.1.1" }
        ],
        requiredLinks: [
          { from: "PC-1", to: "Switch-1", label: "PC 到交换机" },
          { from: "Server-1", to: "Switch-1", label: "服务器到交换机" }
        ],
        requiredPings: [{ from: "PC-1", to: "Server-1" }]
      }),
      scoreRuleJson: JSON.stringify({ total: 100 })
    }
  });

  console.log("Seed completed.");
}

function asset(type: string, name: string, category: string, meta: unknown) {
  return { type, name, category, metaJson: JSON.stringify(meta) };
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
