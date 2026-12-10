import {
  netkeibaDayListFetchOutputSchema,
  netkeibaEntryFetchOutputSchema,
  netkeibaResultFetchOutputSchema,
} from "./netkeiba.schema";
import { SampleRaceDataSource } from "./sample-race-data-source";

describe("SampleRaceDataSource", () => {
  let dataSource: SampleRaceDataSource;

  beforeEach(() => {
    dataSource = new SampleRaceDataSource();
  });

  it("指定年月の race ref を返す", async () => {
    const refs = await dataSource.listRaceRefs(2024, 5);

    expect(refs.length).toBeGreaterThan(0);
    expect(refs.every((ref) => ref.raceId.startsWith("2024"))).toBe(true);
    expect(refs.every((ref) => ref.placeCode === "05" || ref.placeCode === "06")).toBe(true);
    expect(refs.every((ref) => ref.raceDate.startsWith("2024-05-"))).toBe(true);
  });

  it("day-list は芝/ダート/障害を返す", async () => {
    const refs = await dataSource.listRaceRefs(2024, 5);
    const kaisaiIds = [...new Set(refs.map((ref) => ref.raceId.slice(2, 10)))];

    const output = await dataSource.listDayRaces(kaisaiIds);
    const parsed = netkeibaDayListFetchOutputSchema.parse({
      data: output.map((item) => ({ race_id: item.raceId, race_type: item.raceType })),
      errors: [],
    });

    expect(parsed.data.some((item) => item.race_type === "芝")).toBe(true);
    expect(parsed.data.some((item) => item.race_type === "ダート")).toBe(true);
    expect(parsed.data.some((item) => item.race_type === "障害")).toBe(true);
  });

  it("unknown race id を errors に入れる", async () => {
    const refs = await dataSource.listRaceRefs(2024, 5);
    const validRaceId = refs[0]?.raceId ?? "202405990101";

    const entryOutput = await dataSource.fetchEntries([validRaceId, "202405010101"]);
    const resultOutput = await dataSource.fetchResults([validRaceId, "202405010101"]);

    const parsedEntries = netkeibaEntryFetchOutputSchema.parse(entryOutput);
    const parsedResults = netkeibaResultFetchOutputSchema.parse(resultOutput);

    expect(parsedEntries.data).toHaveLength(1);
    expect(parsedResults.data).toHaveLength(1);
    expect(parsedEntries.errors).toHaveLength(1);
    expect(parsedResults.errors).toHaveLength(1);
    expect(parsedEntries.errors[0]?.raceId).toBe("202405010101");
    expect(parsedResults.errors[0]?.raceId).toBe("202405010101");
  });
});
