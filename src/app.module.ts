import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AppController } from "./app.controller";
import { DatabaseModule } from "./database/database.module";
import { PredictionsModule } from "./predictions/predictions.module";
import { RacesModule } from "./races/races.module";
import { ToolsModule } from "./tools/tools.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    PredictionsModule,
    RacesModule,
    ToolsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
