import {
  Controller,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from "@nestjs/common";
import { PredictionsService } from "./predictions.service";

@Controller("races")
export class PredictionsController {
  constructor(private readonly predictionsService: PredictionsService) {}

  @Post(":raceId/predictions")
  @HttpCode(200)
  async createPrediction(@Param("raceId", ParseUUIDPipe) raceId: string) {
    const result = await this.predictionsService.predictRace(raceId);
    if (result.ok) {
      return result.data;
    }

    switch (result.code) {
      case "RACE_NOT_FOUND":
        throw new NotFoundException({ message: result.message });
      case "NO_ENTRIES":
        throw new UnprocessableEntityException({ message: result.message });
      case "LLM_FAILED":
        throw new ServiceUnavailableException({ message: result.message });
    }
  }
}
