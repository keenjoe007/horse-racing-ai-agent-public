import { Controller, Get, NotFoundException, Param, ParseUUIDPipe } from "@nestjs/common";
import { RacesService } from "./races.service";

@Controller("races")
export class RacesController {
  constructor(private readonly racesService: RacesService) {}

  @Get()
  listRaces() {
    return this.racesService.listRaces();
  }

  @Get(":raceId/entries")
  async getRaceEntries(@Param("raceId", ParseUUIDPipe) raceId: string) {
    const entries = await this.racesService.getRaceEntries(raceId);
    if (entries === null) {
      throw new NotFoundException({ message: `Race not found: ${raceId}` });
    }

    return entries;
  }
}
