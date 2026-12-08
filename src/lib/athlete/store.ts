import { kv } from '@vercel/kv';
import type { AthletePublicSummary, GoalRace } from './types';

const GOAL_RACE_KEY = 'athlete:race:goal';

const EMPTY_SUMMARY: AthletePublicSummary = { race: null, phase: null };

// The stored race doc also carries private notes (goals, worries), so copy
// only the public fields rather than spreading it.
function toPublicRace(stored: GoalRace): GoalRace {
  const race: GoalRace = { name: stored.name, date: stored.date };
  if (stored.url) race.url = stored.url;
  return race;
}

export async function getPublicSummary(): Promise<AthletePublicSummary> {
  try {
    const stored = await kv.get<GoalRace>(GOAL_RACE_KEY);
    if (!stored) return EMPTY_SUMMARY;
    return { race: toPublicRace(stored), phase: null };
  } catch (error) {
    console.error('[athlete/store] failed to read public summary:', error);
    return EMPTY_SUMMARY;
  }
}
