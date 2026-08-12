import { NestFactory } from "@nestjs/core";
import { IngestionModule } from "./ingestion.module";
import type { IngestionMode } from "./ingestion.repository";
import { type IngestionRunOptions, IngestionService } from "./ingestion.service";

type ParsedArgs = {
  mode: IngestionMode;
  options: IngestionRunOptions;
};

function parseYearMonth(value: string): { year: number; month: number } {
  const match = value.match(/^(\d{4})-(\d{2})$/);
  if (!match) {
    throw new Error(`Invalid format for year-month: ${value}`);
  }
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  if (month < 1 || month > 12) {
    throw new Error(`Invalid month: ${value}`);
  }
  if (year < 2001) {
    throw new Error(`Year must be 2001 or later: ${value}`);
  }
  return { year, month };
}

function getCurrentJstYearMonth(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
}

export function parseArgs(argv: string[]): ParsedArgs {
  const [modeArg, ...rest] = argv;
  if (!modeArg || (modeArg !== "entry" && modeArg !== "result")) {
    throw new Error("Usage: ingest <entry|result> [--from YYYY-MM --to YYYY-MM]");
  }

  let from: string | undefined;
  let to: string | undefined;
  for (let index = 0; index < rest.length; index += 1) {
    const arg = rest[index];
    if (arg === "--") {
      continue;
    }
    if (arg === "--from") {
      from = rest[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--to") {
      to = rest[index + 1];
      index += 1;
      continue;
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  if (modeArg === "result") {
    if (!from) {
      throw new Error("Usage: ingest result --from YYYY-MM [--to YYYY-MM]");
    }
    const resolvedTo = to ?? getCurrentJstYearMonth();
    const fromParsed = parseYearMonth(from);
    const toParsed = parseYearMonth(resolvedTo);
    const fromIndex = fromParsed.year * 12 + (fromParsed.month - 1);
    const toIndex = toParsed.year * 12 + (toParsed.month - 1);
    if (fromIndex > toIndex) {
      throw new Error(`Invalid range: from=${from} must be before or equal to to=${resolvedTo}`);
    }
    return {
      mode: modeArg,
      options: { from, to: resolvedTo },
    };
  }

  if ((from && !to) || (!from && to)) {
    throw new Error("Both --from and --to are required together.");
  }

  if (from && to) {
    const fromParsed = parseYearMonth(from);
    const toParsed = parseYearMonth(to);
    const fromIndex = fromParsed.year * 12 + (fromParsed.month - 1);
    const toIndex = toParsed.year * 12 + (toParsed.month - 1);
    if (fromIndex > toIndex) {
      throw new Error(`Invalid range: from=${from} must be before or equal to to=${to}`);
    }
  }

  return {
    mode: modeArg,
    options: { from, to },
  };
}

export async function bootstrap() {
  const { mode, options } = parseArgs(process.argv.slice(2));
  const app = await NestFactory.createApplicationContext(IngestionModule);
  try {
    const service = app.get(IngestionService);
    const summary = await service.run(mode, options);
    console.log(JSON.stringify(summary));
    // 全件が正常な除外（障害競走など）で終わった場合は失敗扱いにしない
    const processedRaceCount = summary.ingestedRaceCount + summary.excludedRaceCount;
    if (summary.targetRaceCount > 0 && processedRaceCount === 0) {
      process.exitCode = 1;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Ingestion failed: ${message}`);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

if (process.argv[1]?.endsWith("main.ts")) {
  void bootstrap();
}
