export type Race = {
  id: string;
  raceDate: string;
  track: string;
  distance: number;
  surface: string;
  createdAt: Date;
  updatedAt: Date;
};

export type RaceEntry = {
  id: string;
  horseNumber: number;
  horse: {
    id: string;
    name: string;
    sex: string;
    birthYear: number;
  };
  jockey: {
    id: string;
    name: string;
  };
};
