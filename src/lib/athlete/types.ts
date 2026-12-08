// A calendar date, YYYY-MM-DD, with no time or zone.
export type IsoDate = string;

export interface GoalRace {
  name: string;
  date: IsoDate;
  url?: string;
}

// Everything in here is shown to anonymous visitors on /me/athlete.
// Add a field only if it is on the public allow-list in the Athlete OS plan.
export interface AthletePublicSummary {
  race: GoalRace | null;
  phase: string | null;
}
