import { Injectable } from "@nestjs/common";
import { RaceRepository } from "./race.repository";
import type { Race, RaceEntry } from "./race.types";

@Injectable()
export class RacesService {
  constructor(private readonly raceRepository: RaceRepository) {}

  listRaces(): Promise<Race[]> {
    return this.raceRepository.findAllRaces();
  }

  getRace(raceId: string): Promise<Race | null> {
    return this.raceRepository.findRaceById(raceId);
  }

  async getRaceEntries(raceId: string): Promise<RaceEntry[] | null> {
    const exists = await this.raceRepository.raceExists(raceId);
    if (!exists) {
      return null;
    }

    return this.raceRepository.findEntriesByRaceId(raceId);
  }
}
