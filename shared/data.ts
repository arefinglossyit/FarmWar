// Game data shared by client and server. All numbers are tuning knobs.

export const LANES = 5;
export const SQUAD = 3;
export const WAR_SECONDS = 120;
export const SHOT_TRAVEL = 1; // seconds for poop to cross the field
export const SLOW_SECONDS = 3;
export const SLOW_FACTOR = 1.5; // cooldown multiplier while slowed

export interface Breed {
  name: string;
  unlock: number; // farm level
  cost: number;
  hp: number;
  dmg: number;
  cooldown: number; // seconds between shots
  move: number; // seconds to change lane
  role: string;
  special?: 'slow' | 'double';
}

export const BREEDS = {
  barnyard: { name: 'Barnyard Hen', unlock: 1, cost: 0, hp: 100, dmg: 20, cooldown: 2.0, move: 0.6, role: 'Average at everything' },
  leghorn: { name: 'Leghorn', unlock: 2, cost: 300, hp: 80, dmg: 18, cooldown: 1.4, move: 0.4, role: 'Fast shooter, fragile' },
  rhode: { name: 'Rhode Island Red', unlock: 4, cost: 700, hp: 130, dmg: 24, cooldown: 2.0, move: 0.6, role: 'Solid all-rounder' },
  silkie: { name: 'Silkie', unlock: 6, cost: 1200, hp: 90, dmg: 15, cooldown: 2.2, move: 0.5, role: 'Hits slow the target', special: 'slow' },
  brahma: { name: 'Brahma', unlock: 9, cost: 2500, hp: 220, dmg: 30, cooldown: 3.0, move: 1.0, role: 'Tank, slow' },
  sumatra: { name: 'Sumatra', unlock: 12, cost: 4000, hp: 100, dmg: 45, cooldown: 2.6, move: 0.4, role: 'Glass cannon' },
  cemani: { name: 'Ayam Cemani', unlock: 16, cost: 8000, hp: 160, dmg: 38, cooldown: 1.8, move: 0.4, role: 'Every 4th shot hits double', special: 'double' },
} satisfies Record<string, Breed>;

export type BreedId = keyof typeof BREEDS;
