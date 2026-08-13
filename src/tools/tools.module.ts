import { Module } from "@nestjs/common";
import { RacesModule } from "@src/races/races.module";
import { ToolsController } from "./tools.controller";
import { ToolsService } from "./tools.service";

@Module({
  imports: [RacesModule],
  controllers: [ToolsController],
  providers: [ToolsService],
})
export class ToolsModule {}
