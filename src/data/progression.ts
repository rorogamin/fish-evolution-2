import {
  AchievementDef,
  ActiveAbilityDef,
  BoostDef,
  ChestDef,
  CreatureArchetype,
  EggDef,
  ElementAffix,
  Rarity,
  RebirthTierDef,
} from '../types';
import { AREAS } from './areas';

// Exact 10 Rebirth Tiers from Blueprint
export const REBIRTH_TIERS: RebirthTierDef[] = [
  { tier: 1, requiredLevel: 11, atkMult: 1.5, xpMult: 2, hpMult: 1, speedBonus: 0, coinBonus: 0, defenseBonus: 0, label: '×1.5 ATK, ×2 XP' },
  { tier: 2, requiredLevel: 25, atkMult: 2, xpMult: 6, hpMult: 1, speedBonus: 0.30, coinBonus: 0, defenseBonus: 0, label: '×2 ATK, ×6 XP, +30% Speed' },
  { tier: 3, requiredLevel: 39, atkMult: 2.5, xpMult: 8, hpMult: 2, speedBonus: 0.10, coinBonus: 0, defenseBonus: 0, label: '×2.5 ATK, ×8 XP, ×2 HP, +10% Speed' },
  { tier: 4, requiredLevel: 53, atkMult: 3, xpMult: 9, hpMult: 1, speedBonus: 0.10, coinBonus: 0, defenseBonus: 0, label: '×3 ATK, ×9 XP, +10% Speed' },
  { tier: 5, requiredLevel: 67, atkMult: 3.25, xpMult: 10, hpMult: 1, speedBonus: 0.10, coinBonus: 0.20, defenseBonus: 0, label: '×3.25 ATK, ×10 XP, +10% Speed, +20% Coins' },
  { tier: 6, requiredLevel: 74, atkMult: 1.25, xpMult: 5, hpMult: 1, speedBonus: 0.30, coinBonus: 0.20, defenseBonus: 0.05, label: '×1.25 ATK, ×5 XP, +30% Speed, +20% Coins, +5% Defense' },
  { tier: 7, requiredLevel: 96, atkMult: 4, xpMult: 12, hpMult: 1, speedBonus: 0, coinBonus: 1.00, defenseBonus: 0, label: '×4 ATK, ×12 XP, +100% Coins' },
  { tier: 8, requiredLevel: 115, atkMult: 5, xpMult: 15, hpMult: 2, speedBonus: 0.20, coinBonus: 1.50, defenseBonus: 0, label: '×5 ATK, ×15 XP, ×2 HP, +20% Speed, +150% Coins' },
  { tier: 9, requiredLevel: 139, atkMult: 5, xpMult: 4, hpMult: 1, speedBonus: 0.25, coinBonus: 0.50, defenseBonus: 0, label: '×5 ATK, ×4 XP, +25% Speed, +50% Coins' },
  { tier: 10, requiredLevel: 151, atkMult: 2, xpMult: 2, hpMult: 2, speedBonus: 0, coinBonus: 1.00, defenseBonus: 0, label: '×2 ATK, ×2 XP, ×2 HP, +100% Coins' },
];

export const ACTIVE_ABILITIES: ActiveAbilityDef[] = [
  { id: 'ice_spike', name: 'Ice Spike', key: '1', cooldown: 6, damageMult: 3.5, cost: 250, unlockArea: 1, color: '#38bdf8', description: 'Launches crystalline ice spikes forward, dealing 3.5× damage and chilling targets.' },
  { id: 'fireball', name: 'Fireball', key: '2', cooldown: 9, damageMult: 5.5, cost: 4500, unlockArea: 2, color: '#f97316', description: 'Hurls an explosive hydrothermal fireball dealing 5.5× AOE damage.' },
  { id: 'charge', name: 'Charge', key: '3', cooldown: 7, damageMult: 4.0, cost: 45000, unlockArea: 3, color: '#22c55e', description: 'Surges forward at high speed, ramming all foes in your path for 4× damage.' },
  { id: 'boss_sword', name: 'Boss Sword', key: '4', cooldown: 14, damageMult: 10.0, cost: 450000, unlockArea: 4, color: '#eab308', description: 'Summons a radiant spectral blade that cleaves the strongest nearby foe for 10× damage.' },
];

// 25 Area-Themed Pet Eggs (Areas 1..21 + 4 Endgame Mythic Eggs)
const PET_ARCHETYPES: CreatureArchetype[] = ['fish', 'turtle', 'puffer', 'shark', 'crab', 'octopus', 'dolphin', 'eel', 'angler', 'whale', 'dragon', 'leviathan', 'cosmic'];
const EGG_WEIGHTS: Array<{ rarity: Rarity; weight: number; bonusScale: number }> = [
  { rarity: 'Common', weight: 48, bonusScale: 1.0 },
  { rarity: 'Uncommon', weight: 27, bonusScale: 2.2 },
  { rarity: 'Rare', weight: 14.5, bonusScale: 4.2 },
  { rarity: 'Epic', weight: 6.8, bonusScale: 7.5 },
  { rarity: 'Legendary', weight: 2.9, bonusScale: 14.0 },
  { rarity: 'Mythical', weight: 0.8, bonusScale: 26.0 },
];

const PET_NAMES_BY_RARITY = [
  ['Bubble Fin', 'Reef Pup', 'Tiny Guppy', 'Pebble Crab', 'Kelp Sprite'],
  ['Coral Turtle', 'Spark Minnow', 'Wave Ray', 'Jade Shrimp', 'Shell Buddy'],
  ['Azure Sharklet', 'Neon Squid', 'Glacier Seal', 'Gilded Seahorse', 'Prism Jelly'],
  ['Abyssal Drake', 'Storm Narwhal', 'Volcanic Crab', 'Eclipse Orca', 'Crystal Ray'],
  ['Atlantean Wyrm', 'Solaris Dolphin', 'Thunder Kraken', 'Aether Whale', 'Frost Phoenix'],
  ['Cosmic Leviathan', 'Void Sovereign', 'Infinity Seraph', 'Genesis Dragon', 'Omega Kraken'],
];

// Area 1 untouched; Area 2 costs 3x higher; Area 3+ costs 10x higher for earned progression
const EARLY_EGG_COSTS = [150, 13500, 2800000];

export const EGGS: EggDef[] = Array.from({ length: 25 }, (_, i) => {
  const area = AREAS[Math.min(i, AREAS.length - 1)];
  const isEndgame = i >= 21;
  const cost =
    i < EARLY_EGG_COSTS.length
      ? EARLY_EGG_COSTS[i]
      : Math.round(EARLY_EGG_COSTS[2] * Math.pow(6.5, i - 2));
  // Area 1 stays +5% (1.05x); tighter per-tier growth so Area 2-3 remain challenging
  const baseBonus =
    i === 0 ? 0.05 : i === 1 ? 0.06 : i === 2 ? 0.075 : Number((0.075 * Math.pow(1.28, i - 2)).toFixed(3));
  const baseMult = Number((1 + baseBonus).toFixed(2));
  const eggTitle = isEndgame
    ? ['Celestial Vault Egg', 'Singularity Egg', 'Genesis Egg', 'Infinity Egg'][i - 21]
    : `${area.name} Egg`;

  return {
    id: `egg_${i + 1}`,
    name: eggTitle,
    areaId: Math.min(21, i + 1),
    cost,
    color: area.ambientLight,
    accentColor: area.sunColor,
    baseMultiplier: baseMult,
    pool: EGG_WEIGHTS.map((w, rIdx) => ({
      speciesName: `${isEndgame ? 'Mythic ' : ''}${PET_NAMES_BY_RARITY[rIdx][(i + rIdx) % 5]}`,
      rarity: w.rarity,
      weight: w.weight,
      mult: Number((1 + baseBonus * w.bonusScale).toFixed(2)),
      archetype: PET_ARCHETYPES[(i + rIdx * 2) % PET_ARCHETYPES.length],
      color: [0x94a3b8, 0x34d399, 0x38bdf8, 0xc084fc, 0xfbbf24, 0xf43f5e][rIdx],
    })),
  };
});

// Area-Themed Equipment Chests (Area 2 .. Area 21 = 20 chests)
const EARLY_CHEST_COSTS = [25500, 5200000];
export const CHESTS: ChestDef[] = AREAS.slice(1).map((area, idx) => ({
  id: `chest_area_${area.id}`,
  name: `${area.name} Chest`,
  areaId: area.id,
  cost:
    idx < EARLY_CHEST_COSTS.length
      ? EARLY_CHEST_COSTS[idx]
      : Math.round(EARLY_CHEST_COSTS[1] * Math.pow(6.5, idx - 1)),
  areaPowerMult: Number(Math.pow(1.22, idx).toFixed(2)),
  color: area.waterColor,
  trimColor: area.causticTint,
}));

export const GEAR_SLOTS = ['Dorsal Crest', 'Coral Scale', 'Abyssal Fang', 'Tidal Fin', 'Shell Aegis', 'Lumen Crown', 'Trench Relic'];
export const ELEMENTS: ElementAffix[] = ['Fire', 'Water', 'Nature', 'Light', 'Void'];
export const ELEMENT_COLORS: Record<ElementAffix, string> = {
  Fire: '#f97316',
  Water: '#38bdf8',
  Nature: '#22c55e',
  Light: '#fde047',
  Void: '#c084fc',
};

export const PET_SLOT_COSTS = [600, 5000, 45000, 400000, 4e6, 5e7, 8e8, 1.5e10, 4e11];
export const GEAR_SLOT_COSTS = [12000, 350000, 1.2e7, 5e8];

export const BOOSTS: BoostDef[] = [
  { id: 'coins_2x', name: '2× Coins Tide', description: 'Double all Coin rewards for 10 minutes.', durationSec: 600, costCoins: 2500, color: '#fbbf24' },
  { id: 'xp_2x', name: '2× Evolution Surge', description: 'Double all XP gains for 10 minutes.', durationSec: 600, costCoins: 3000, color: '#38bdf8' },
  { id: 'dmg_2x', name: '2× Apex Fury', description: 'Double your Attack Damage for 10 minutes.', durationSec: 600, costCoins: 3500, color: '#f43f5e' },
  { id: 'luck_2x', name: '2× Golden Luck', description: 'Doubles rare Pet and Equipment roll odds for 10 minutes.', durationSec: 600, costCoins: 5000, color: '#c084fc' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ach_kills_50', title: 'First Feast', description: 'Defeat 50 enemies or food.', stat: 'totalKills', target: 50, rewardCoins: 250, permBonusDesc: '+10% ATK', permAtkBonus: 0.10 },
  { id: 'ach_kills_500', title: 'Reef Predator', description: 'Defeat 500 enemies or food.', stat: 'totalKills', target: 500, rewardCoins: 5000, permBonusDesc: '+20% ATK', permAtkBonus: 0.20 },
  { id: 'ach_kills_5000', title: 'Apex Hunter', description: 'Defeat 5,000 enemies or food.', stat: 'totalKills', target: 5000, rewardCoins: 250000, permBonusDesc: '+35% ATK', permAtkBonus: 0.35 },
  { id: 'ach_boss_1', title: 'Boss Slayer', description: 'Defeat your first Area Boss.', stat: 'bossKills', target: 1, rewardCoins: 500, permBonusDesc: '+15% Coins', permCoinBonus: 0.15 },
  { id: 'ach_boss_25', title: 'Monarch Breaker', description: 'Defeat 25 Area Bosses.', stat: 'bossKills', target: 25, rewardCoins: 50000, permBonusDesc: '+30% Coins', permCoinBonus: 0.30 },
  { id: 'ach_lvl_7', title: 'Into the Deep', description: 'Reach Evolution Level 7 (Catfish).', stat: 'maxLevel', target: 7, rewardCoins: 1500, permBonusDesc: '+15% XP', permXpBonus: 0.15 },
  { id: 'ach_lvl_14', title: 'Abyss Walker', description: 'Reach Evolution Level 14 (Giant Crab).', stat: 'maxLevel', target: 14, rewardCoins: 50000, permBonusDesc: '+25% XP', permXpBonus: 0.25 },
  { id: 'ach_lvl_50', title: 'Deep Sea Titan', description: 'Reach Evolution Level 50.', stat: 'maxLevel', target: 50, rewardCoins: 5000000, permBonusDesc: '+50% XP', permXpBonus: 0.50 },
  { id: 'ach_rebirth_1', title: 'Reborn in the Current', description: 'Complete your first Rebirth.', stat: 'rebirths', target: 1, rewardCoins: 10000, permBonusDesc: '+25% ATK', permAtkBonus: 0.25 },
  { id: 'ach_rebirth_5', title: 'Eternal Cycle', description: 'Complete 5 Rebirths.', stat: 'rebirths', target: 5, rewardCoins: 2500000, permBonusDesc: '+50% Coins', permCoinBonus: 0.50 },
  { id: 'ach_egg_10', title: 'Hatchling Keeper', description: 'Hatch 10 Pet Eggs.', stat: 'eggsHatched', target: 10, rewardCoins: 1000, permBonusDesc: '+15% Coins', permCoinBonus: 0.15 },
  { id: 'ach_chest_10', title: 'Sunken Treasure', description: 'Open 10 Equipment Chests.', stat: 'chestsOpened', target: 10, rewardCoins: 15000, permBonusDesc: '+15% ATK', permAtkBonus: 0.15 },
  { id: 'ach_combo_20', title: 'Feeding Frenzy', description: 'Reach a 20× Kill Combo.', stat: 'maxCombo', target: 20, rewardCoins: 5000, permBonusDesc: '+20% XP', permXpBonus: 0.20 },
];

export const DAILY_LOGIN_REWARDS = [
  { day: 1, coins: 250, label: '250 Coins' },
  { day: 2, coins: 1200, label: '1.2K Coins' },
  { day: 3, coins: 6000, label: '6K Coins' },
  { day: 4, coins: 25000, label: '25K Coins' },
  { day: 5, coins: 125000, label: '125K Coins' },
  { day: 6, coins: 600000, label: '600K Coins' },
  { day: 7, coins: 3000000, label: '3M Coins' },
];
