import { Controller, Get, Query } from "@nestjs/common";
import { AssetsService } from "./assets.service";

@Controller("assets")
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Get()
  list(@Query("type") type?: string) {
    return this.assetsService.list(type);
  }
}

