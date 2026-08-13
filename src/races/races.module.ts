import { Module } from "@nestjs/common";
import { DatabaseModule } from "@src/database/database.module";
import { RaceRepository } from "./race.repository";
import { RacesController } from "./races.controller";
import { RacesService } from "./races.service";

@Module({
  imports: [DatabaseModule],
  controllers: [RacesController],
  providers: [RacesService, RaceRepository],
  exports: [RacesService],
})
export class RacesModule {}
