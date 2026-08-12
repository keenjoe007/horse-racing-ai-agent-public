import { z } from "zod";

export const netkeibaRaceSchema = z.object({
  id: z.string().regex(/^\d{12}$/),
  race_number: z.number().int().positive(),
  race_name: z.string().min(1),
  race_date: z.iso.date(),
  type: z.string().min(1),
  length: z.number().int().positive(),
  place: z.string().min(1),
  course: z.string().min(1),
  head_count: z.number().int().positive(),
});

const commonEntryRowSchema = z.object({
  race_id: z.string().regex(/^\d{12}$/),
  horse_number: z.number().int().positive(),
  horse_id: z.string().regex(/^\d+$/),
  horse_name: z.string().min(1),
  gender: z.string().min(1),
  age: z.number().int().positive(),
  jockey_id: z.string().regex(/^\d+$/),
  jockey_name: z.string().min(1),
  burden: z.number().nullable(),
  weight: z.number().nullable(),
  weight_diff: z.number().nullable(),
});

export const netkeibaEntryRowSchema = commonEntryRowSchema.extend({
  id: z.string().regex(/^\d{14}$/),
});

export const netkeibaResultRowSchema = commonEntryRowSchema.extend({
  id: z.string().regex(/^\d{14}$/),
  rank: z.number().int().positive().nullable(),
});

export const netkeibaFetchErrorSchema = z.object({
  raceId: z.string().regex(/^\d{12}$/),
  message: z.string().min(1),
});

export const netkeibaRaceListRefSchema = z.object({
  race_id: z.string().regex(/^\d{12}$/),
  race_date: z.iso.date(),
});
export const netkeibaDayRaceSchema = z.object({
  race_id: z.string().regex(/^\d{12}$/),
  race_type: z.enum(["芝", "ダート", "障害"]),
});

export const netkeibaRaceListFetchOutputSchema = z.object({
  data: z.array(netkeibaRaceListRefSchema),
  errors: z.array(netkeibaFetchErrorSchema),
});
export const netkeibaDayListFetchOutputSchema = z.object({
  data: z.array(netkeibaDayRaceSchema),
  errors: z.array(netkeibaFetchErrorSchema),
});

export const netkeibaEntryFetchOutputSchema = z.object({
  data: z.array(
    z.object({
      race: netkeibaRaceSchema,
      entries: z.array(netkeibaEntryRowSchema),
    }),
  ),
  errors: z.array(netkeibaFetchErrorSchema),
});

export const netkeibaResultFetchOutputSchema = z.object({
  data: z.array(
    z.object({
      race: netkeibaRaceSchema,
      results: z.array(netkeibaResultRowSchema),
    }),
  ),
  errors: z.array(netkeibaFetchErrorSchema),
});

export type NetkeibaRace = z.infer<typeof netkeibaRaceSchema>;
export type NetkeibaEntryRow = z.infer<typeof netkeibaEntryRowSchema>;
export type NetkeibaResultRow = z.infer<typeof netkeibaResultRowSchema>;
export type NetkeibaFetchError = z.infer<typeof netkeibaFetchErrorSchema>;
export type NetkeibaDayRace = z.infer<typeof netkeibaDayRaceSchema>;
export type NetkeibaEntry = z.infer<typeof netkeibaEntryFetchOutputSchema>["data"][number];
export type NetkeibaResult = z.infer<typeof netkeibaResultFetchOutputSchema>["data"][number];
export type NetkeibaFetchResult<T> = {
  data: T[];
  errors: NetkeibaFetchError[];
};
