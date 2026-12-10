import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { DatabaseModule } from "@src/database/database.module";
import { IngestionRepository } from "./ingestion.repository";
import { IngestionService } from "./ingestion.service";
import { RACE_DATA_SOURCE } from "./race-data-source.token";
import { SampleRaceDataSource } from "./sample-race-data-source";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
  ],
  providers: [
    IngestionService,
    IngestionRepository,
    {
      provide: RACE_DATA_SOURCE,
      useClass: SampleRaceDataSource,
    },
  ],
})
export class IngestionModule {}
