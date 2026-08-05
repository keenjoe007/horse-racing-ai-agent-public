import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import { ToolsService } from "./tools.service";

@Controller("tools")
export class ToolsController {
  constructor(private readonly toolsService: ToolsService) {}

  @Post("execute")
  @HttpCode(200)
  execute(@Body() body: unknown) {
    return this.toolsService.execute(body);
  }
}
