import type { ConfigService } from "@nestjs/config";

export function getDatabaseUrl(configService: ConfigService): string {
  const directUrl = configService.get<string>("DATABASE_URL");
  if (directUrl) {
    return directUrl;
  }

  const host = configService.get<string>("DB_HOST", "localhost");
  const port = configService.get<string>("DB_PORT", "5436");
  const username = configService.get<string>("DB_USERNAME", "horse_racing_ai");
  const password = configService.get<string>("DB_PASSWORD", "horse_racing_ai");
  const database = configService.get<string>("DB_DATABASE", "horse_racing_ai");

  return `postgresql://${username}:${password}@${host}:${port}/${database}`;
}
