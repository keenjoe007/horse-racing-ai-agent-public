import { Module } from "@nestjs/common";
import { LlmModule } from "@src/llm/llm.module";
import { RacesModule } from "@src/races/races.module";
import { PredictionsController } from "./predictions.controller";
import { PredictionsService } from "./predictions.service";

@Module({
  imports: [RacesModule, LlmModule],
  controllers: [PredictionsController],
  providers: [PredictionsService],
})
export class PredictionsModule {}
