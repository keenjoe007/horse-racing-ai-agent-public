import type { NetkeibaEntry, NetkeibaFetchResult, NetkeibaResult } from "./netkeiba.schema";

export interface RaceListRef {
  raceId: string;
  placeCode: string;
  raceDate: string;
}

export interface DayRaceRef {
  raceId: string;
  raceType: "芝" | "ダート" | "障害";
}

export interface RaceDataSource {
  listRaceRefs(year: number, month: number): Promise<RaceListRef[]>;
  listDayRaces(kaisaiIds: string[]): Promise<DayRaceRef[]>;
  fetchEntries(raceIds: string[]): Promise<NetkeibaFetchResult<NetkeibaEntry>>;
  fetchResults(raceIds: string[]): Promise<NetkeibaFetchResult<NetkeibaResult>>;
}
