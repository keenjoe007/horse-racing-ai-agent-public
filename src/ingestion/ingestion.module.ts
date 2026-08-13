import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { DatabaseModule } from "@src/database/database.module";
import { IngestionRepository } from "./ingestion.repository";
import { IngestionService } from "./ingestion.service";
import { NetkeibaScraperDataSource } from "./netkeiba-scraper-data-source";
import { RACE_DATA_SOURCE } from "./race-data-source.token";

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
      useClass: NetkeibaScraperDataSource,
    },
  ],
})
export class IngestionModule {}
