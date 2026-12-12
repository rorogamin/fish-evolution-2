import {
  ACHIEVEMENTS,
  CHESTS,
  EGGS,
  ELEMENTS,
  GEAR_SLOTS,
  REBIRTH_TIERS,
} from '../data/progression';
import { getSpecies } from '../data/species';
import {
  DerivedStats,
  GearInstance,
  GearStatRoll,
  PetInstance,
  Rarity,
  SaveState,
} from '../types';
import { RARITY_ORDER, uid } from '../utils/format';

export function getPetEffectiveMult(pet: PetInstance): number {
  // Merging scales the pet's bonus power (+50% bonus per merge tier); EVO adds +6% per tier
  const baseBonus = Math.max(0.02, pet.baseMult - 1);
  const mergeFactor = 1 + pet.mergeTier * 0.5;
  const evoFactor = 1 + pet.evoTier * 0.06;
  return 1 + baseBonus * mergeFactor * evoFactor;
}

export function getGearEffectiveStats(gear: GearInstance): Record<'damage' | 'hp' | 'xp' | 'coins', number> {
  const out = { damage: 0, hp: 0, xp: 0, coins: 0 };
  for (const s of gear.stats) {
    out[s.stat] += s.value;
  }
  if (gear.element) {
    const bonus = gear.elementBonus;
    if (gear.element === 'Fire') out.damage += bonus;
    else if (gear.element === 'Water') out.hp += bonus;
    else if (gear.element === 'Nature') out.xp += bonus;
    else if (gear.element === 'Light') out.coins += bonus;
    else if (gear.element === 'Void') {
      out.damage += bonus * 0.6;
      out.xp += bonus * 0.6;
    }
  }
  return out;
}

export function getTalentCost(type: 'atk' | 'coins' | 'xp' | 'attackSpeed', currentLevel: number): number {
  if (type === 'atk') return Math.round(10 * Math.pow(1.35, currentLevel));
  if (type === 'coins') return Math.round(20 * Math.pow(1.5, currentLevel));
  if (type === 'xp') return Math.round(5000 * Math.pow(1.3, currentLevel));
  return Math.round(25000 * Math.pow(1.42, currentLevel));
}

export function calculateDerivedStats(
  state: SaveState,
  comboCount: number
): DerivedStats {
  const species = getSpecies(state.level);

  // 1. Rebirth cumulative multipliers
  let rebAtk = 1;
  let rebXp = 1;
  let rebHp = 1;
  let rebSpeed = 0;
  let rebCoins = 0;
  let rebDef = 0;
  for (let i = 0; i < Math.min(state.rebirths, REBIRTH_TIERS.length); i++) {
    const t = REBIRTH_TIERS[i];
    rebAtk *= t.atkMult;
    rebXp *= t.xpMult;
    rebHp *= t.hpMult;
    rebSpeed += t.speedBonus;
    rebCoins += t.coinBonus;
    rebDef += t.defenseBonus;
  }

  // 2. Talents
  const talAtk = 1 + state.talents.atk * 0.01;
  const talCoins = 1 + state.talents.coins * 0.01;
  const talXp = 1 + state.talents.xp * 0.01;
  const atkSpeedReduction = Math.min(0.5, state.talents.attackSpeed * 0.01);

  // 3. Equipped Pets
  let petBonusMult = 1;
  for (const p of state.pets) {
    if (p.equipped) {
      petBonusMult += getPetEffectiveMult(p) - 1;
    }
  }

  // 4. Equipped Gear
  let gearDmg = 1;
  let gearHp = 1;
  let gearXp = 1;
  let gearCoins = 1;
  let hasMythicGear = false;
  for (const g of state.gear) {
    if (!g.equipped) continue;
    if (g.rarity === 'Mythical') hasMythicGear = true;
    const eff = getGearEffectiveStats(g);
    gearDmg += eff.damage;
    gearHp += eff.hp;
    gearXp += eff.xp;
    gearCoins += eff.coins;
  }

  // 5. Achievements permanent bonuses
  let achAtk = 1;
  let achCoins = 1;
  let achXp = 1;
  for (const a of ACHIEVEMENTS) {
    if (state.claimedAchievements.includes(a.id)) {
      if (a.permAtkBonus) achAtk += a.permAtkBonus;
      if (a.permCoinBonus) achCoins += a.permCoinBonus;
      if (a.permXpBonus) achXp += a.permXpBonus;
    }
  }

  // 6. Active Boosts
  const now = Date.now();
  const boostCoins = (state.activeBoosts['coins_2x'] ?? 0) > now ? 2 : 1;
  const boostXp = (state.activeBoosts['xp_2x'] ?? 0) > now ? 2 : 1;
  const boostDmg = (state.activeBoosts['dmg_2x'] ?? 0) > now ? 2 : 1;
  const boostLuck = (state.activeBoosts['luck_2x'] ?? 0) > now ? 2 : 1;

  // 7. Combo multiplier: Area 1 unchanged (up to 2x); tighter early cap in Area 2-3, scales up with rebirths to 10x
  const comboCap = Math.min(10, 1.7 + state.highestAreaUnlocked * 0.3 + state.rebirths * 0.75);
  const comboMult = Math.min(comboCap, 1 + comboCount * 0.025);

  const damage =
    species.baseDamage *
    rebAtk *
    talAtk *
    petBonusMult *
    gearDmg *
    achAtk *
    boostDmg;

  const maxHp =
    species.baseMaxHp *
    rebHp *
    (1 + (petBonusMult - 1) * 0.25) *
    gearHp;

  const xpMult =
    rebXp *
    talXp *
    (1 + (petBonusMult - 1) * 0.18) *
    gearXp *
    achXp *
    boostXp;

  const coinMult =
    (1 + rebCoins) *
    talCoins *
    (1 + (petBonusMult - 1) * 0.22) *
    gearCoins *
    achCoins *
    boostCoins;

  const moveSpeed = 14 * (1 + rebSpeed);
  const defense = Math.min(0.85, rebDef);
  const attackCooldown = Math.max(0.16, 0.52 * (1 - atkSpeedReduction));
  const luckMult = boostLuck;

  return {
    damage,
    maxHp,
    xpMult,
    coinMult,
    moveSpeed,
    defense,
    attackCooldown,
    luckMult,
    maxPetSlots: 3 + state.talents.petSlotsUnlocked,
    maxGearSlots: 3 + state.talents.gearSlotsUnlocked,
    hasMythicGear,
    comboMult,
  };
}

export function hatchEggRoll(eggIndex: number, luckMult: number): PetInstance {
  const egg = EGGS[Math.max(0, Math.min(EGGS.length - 1, eggIndex))];
  const adjusted = egg.pool.map((entry, idx) => ({
    entry,
    w: idx >= 2 ? entry.weight * Math.pow(luckMult, idx * 0.35) : entry.weight,
  }));
  const totalW = adjusted.reduce((sum, x) => sum + x.w, 0);
  let r = Math.random() * totalW;
  let chosen = adjusted[0].entry;
  for (const item of adjusted) {
    r -= item.w;
    if (r <= 0) {
      chosen = item.entry;
      break;
    }
  }
  return {
    uid: uid('pet'),
    speciesName: chosen.speciesName,
    eggId: egg.id,
    rarity: chosen.rarity,
    baseMult: chosen.mult,
    mergeTier: 0,
    evoTier: 0,
    xp: 0,
    archetype: chosen.archetype,
    color: chosen.color,
    equipped: false,
    locked: false,
    isNew: true,
  };
}

export function mergeAllPets(state: SaveState): number {
  let mergesDone = 0;
  let keepGoing = true;
  while (keepGoing) {
    keepGoing = false;
    const groups = new Map<string, PetInstance[]>();
    for (const p of state.pets) {
      if (p.locked) continue;
      const key = `${p.speciesName}|${p.rarity}|${p.mergeTier}`;
      const arr = groups.get(key) ?? [];
      arr.push(p);
      groups.set(key, arr);
    }
    for (const arr of groups.values()) {
      if (arr.length >= 3) {
        arr.sort((a, b) => Number(b.equipped) - Number(a.equipped) || b.evoTier - a.evoTier);
        const [main, sacrifice1, sacrifice2] = arr;
        main.mergeTier += 1;
        main.evoTier = Math.max(main.evoTier, sacrifice1.evoTier, sacrifice2.evoTier);
        main.isNew = true;
        const removeIds = new Set([sacrifice1.uid, sacrifice2.uid]);
        state.pets = state.pets.filter((p) => !removeIds.has(p.uid));
        mergesDone++;
        keepGoing = true;
        break;
      }
    }
  }
  return mergesDone;
}

const GEAR_RARITY_WEIGHTS: Array<{ rarity: Rarity; weight: number; mult: number; statCount: [number, number] }> = [
  { rarity: 'Common', weight: 46, mult: 0.05, statCount: [1, 1] },
  { rarity: 'Uncommon', weight: 28, mult: 0.10, statCount: [1, 2] },
  { rarity: 'Rare', weight: 15, mult: 0.18, statCount: [2, 2] },
  { rarity: 'Epic', weight: 7.2, mult: 0.34, statCount: [2, 3] },
  { rarity: 'Legendary', weight: 3.0, mult: 0.65, statCount: [3, 4] },
  { rarity: 'Mythical', weight: 0.8, mult: 1.35, statCount: [4, 4] },
];

export function rollChestGear(chestIndex: number, luckMult: number): GearInstance {
  const chest = CHESTS[Math.max(0, Math.min(CHESTS.length - 1, chestIndex))];
  const adjusted = GEAR_RARITY_WEIGHTS.map((entry, idx) => ({
    entry,
    w: idx >= 2 ? entry.weight * Math.pow(luckMult, idx * 0.35) : entry.weight,
  }));
  const totalW = adjusted.reduce((sum, x) => sum + x.w, 0);
  let r = Math.random() * totalW;
  let chosen = adjusted[0].entry;
  for (const item of adjusted) {
    r -= item.w;
    if (r <= 0) {
      chosen = item.entry;
      break;
    }
  }

  const slotType = GEAR_SLOTS[Math.floor(Math.random() * GEAR_SLOTS.length)];
  const numStats =
    chosen.statCount[0] +
    Math.floor(Math.random() * (chosen.statCount[1] - chosen.statCount[0] + 1));

  const availableStats: Array<'damage' | 'hp' | 'xp' | 'coins'> = ['damage', 'hp', 'xp', 'coins'];
  const stats: GearStatRoll[] = [];
  for (let i = 0; i < numStats; i++) {
    const idx = Math.floor(Math.random() * availableStats.length);
    const stat = availableStats.splice(idx, 1)[0];
    const variance = 0.85 + Math.random() * 0.35;
    stats.push({
      stat,
      value: Number((chosen.mult * chest.areaPowerMult * variance).toFixed(3)),
    });
  }

  const rarityIdx = RARITY_ORDER.indexOf(chosen.rarity);
  const hasElement = Math.random() < 0.25 + rarityIdx * 0.14;
  const element = hasElement ? ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)] : null;
  const elementBonus = element
    ? Number((chosen.mult * chest.areaPowerMult * 0.45).toFixed(3))
    : 0;

  return {
    uid: uid('gear'),
    name: `${element ? `${element} ` : ''}${slotType}`,
    slotType,
    areaId: chest.areaId,
    rarity: chosen.rarity,
    stats,
    element,
    elementBonus,
    equipped: false,
    locked: false,
    isNew: true,
  };
}
