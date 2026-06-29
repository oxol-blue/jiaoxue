import { Injectable } from "@nestjs/common";
import { readJson } from "../common/json";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AssetsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(type?: string) {
    const assets = await this.prisma.asset.findMany({
      where: type ? { type } : undefined,
      orderBy: [{ type: "asc" }, { category: "asc" }, { id: "asc" }]
    });
    return assets.map((asset) => ({ ...asset, meta: readJson(asset.metaJson, {}) }));
  }
}

