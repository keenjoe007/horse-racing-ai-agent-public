import {
  netkeibaDayListFetchOutputSchema,
  netkeibaEntryFetchOutputSchema,
  netkeibaRaceListFetchOutputSchema,
  netkeibaResultFetchOutputSchema,
} from "./netkeiba.schema";

describe("netkeiba schemas", () => {
  it("race-list 出力を受け付ける", () => {
    const payload = {
      data: [
        { race_id: "202406010101", race_date: "2024-01-06" },
        { race_id: "202406010102", race_date: "2024-01-06" },
      ],
      errors: [],
    };
    expect(netkeibaRaceListFetchOutputSchema.safeParse(payload).success).toBe(true);
  });

  it("race_date を欠く race-list 出力を拒否する", () => {
    const payload = {
      data: [{ race_id: "202406010101" }],
      errors: [],
    };
    expect(netkeibaRaceListFetchOutputSchema.safeParse(payload).success).toBe(false);
  });

  it("day-list 出力を受け付ける", () => {
    const payload = {
      data: [
        { race_id: "202607020501", race_type: "芝" },
        { race_id: "202607020509", race_type: "障害" },
      ],
      errors: [],
    };
    expect(netkeibaDayListFetchOutputSchema.safeParse(payload).success).toBe(true);
  });

  it("day-list の race_type 不正値を拒否する", () => {
    const payload = {
      data: [{ race_id: "202607020501", race_type: "未知" }],
      errors: [],
    };
    expect(netkeibaDayListFetchOutputSchema.safeParse(payload).success).toBe(false);
  });

  it("entry 出力を受け付ける", () => {
    const payload = {
      data: [
        {
          race: {
            id: "202406010101",
            race_number: 1,
            race_name: "3歳未勝利",
            race_date: "2024-01-06",
            type: "ダート",
            length: 1200,
            place: "中山",
            course: "中山ダート1200",
            head_count: 16,
          },
          entries: [
            {
              id: "20240601010101",
              race_id: "202406010101",
              horse_number: 1,
              horse_id: "2021103189",
              horse_name: "コーストガード",
              gender: "牡",
              age: 3,
              jockey_id: "01207",
              jockey_name: "佐藤",
              burden: 54.0,
              weight: 470,
              weight_diff: 2,
            },
          ],
        },
      ],
      errors: [],
    };
    expect(netkeibaEntryFetchOutputSchema.safeParse(payload).success).toBe(true);
  });

  it("result で rank=null を受け付ける", () => {
    const payload = {
      data: [
        {
          race: {
            id: "202406010103",
            race_number: 3,
            race_name: "3歳新馬",
            race_date: "2024-01-06",
            type: "ダート",
            length: 1200,
            place: "中山",
            course: "中山ダート1200",
            head_count: 16,
          },
          results: [
            {
              id: "20240601010301",
              race_id: "202406010103",
              rank: null,
              horse_number: 1,
              horse_id: "2021102025",
              horse_name: "ガラスノイチゴ",
              gender: "牝",
              age: 3,
              jockey_id: "01029",
              jockey_name: "武士沢",
              burden: 55.0,
              weight: null,
              weight_diff: null,
            },
          ],
        },
      ],
      errors: [],
    };
    expect(netkeibaResultFetchOutputSchema.safeParse(payload).success).toBe(true);
  });

  it("必須項目が欠けると拒否する", () => {
    const payload = {
      data: [
        {
          race: {
            id: "202406010101",
          },
          entries: [],
        },
      ],
      errors: [],
    };
    expect(netkeibaEntryFetchOutputSchema.safeParse(payload).success).toBe(false);
  });
});
