export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' | 'Mythical';
export type ElementAffix = 'Fire' | 'Water' | 'Nature' | 'Light' | 'Void';
export type AttackStyle = 'bite' | 'laser' | 'slam';
export type AutoFarmTarget = 'everything' | 'food' | 'weak_enemies' | 'strong_enemies' | 'boss';

export type CreatureArchetype =
  | 'fish'
  | 'turtle'
  | 'puffer'
  | 'catfish'
  | 'square'
  | 'lionfish'
  | 'swordfish'
  | 'eel'
  | 'shark'
  | 'crab'
  | 'octopus'
  | 'sunfish'
  | 'dolphin'
  | 'batfish'
  | 'crocodile'
  | 'angler'
  | 'whale'
  | 'dragon'
  | 'leviathan'
  | 'cosmic';

export type FoodArchetype =
  | 'coral_pink'
  | 'coral_blue'
  | 'coral_branchy'
  | 'seagrass'
  | 'coral_flat'
  | 'seashell'
  | 'coral_orange'
  | 'jellyfish'
  | 'isopod'
  | 'seadevil'
  | 'crystal'
  | 'kelp_orb'
  | 'thermal_clam'
  | 'star_bloom'
  | 'void_pearl';

export interface SpeciesDef {
  level: number;
  name: string;
  baseDamage: number;
  baseMaxHp: number;
  xpToNext: number;
  areaTier: number;
  archetype: CreatureArchetype;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  scale: number;
  attackStyle: AttackStyle;
}

export type EntityKind = 'food' | 'enemy' | 'miniboss' | 'boss';

export interface AreaEntityDef {
  id: string;
  name: string;
  kind: EntityKind;
  spawnCount: number;
  maxHp: number;
  baseDamage: number;
  xpReward: number;
  coinReward: number;
  archetype: CreatureArchetype | FoodArchetype;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  scale: number;
  respawnSeconds: number;
  aggroRange?: number;
  speed?: number;
}

export interface AreaDef {
  id: number; // 1..21
  name: string;
  subtitle: string;
  unlockLevel: number;
  waterColor: number;
  fogColor: number;
  fogDensity: number;
  seabedColor: number;
  seabedAccent: number;
  ambientLight: number;
  sunColor: number;
  sunIntensity: number;
  causticTint: number;
  hasVerticality: boolean;
  hasHazards: boolean;
  hazardColor?: number;
  arenaRadius: number;
  entities: AreaEntityDef[];
  eggTierIndex: number; // 0..24
  chestTierIndex: number; // -1 for Area 1, 0..19 for Area 2..21
}

export interface RebirthTierDef {
  tier: number;
  requiredLevel: number;
  atkMult: number;
  xpMult: number;
  hpMult: number;
  speedBonus: number;
  coinBonus: number;
  defenseBonus: number;
  label: string;
}

export interface EggDef {
  id: string;
  name: string;
  areaId: number;
  cost: number;
  color: number;
  accentColor: number;
  baseMultiplier: number;
  pool: Array<{
    speciesName: string;
    rarity: Rarity;
    weight: number;
    mult: number;
    archetype: CreatureArchetype;
    color: number;
  }>;
}

export interface PetInstance {
  uid: string;
  speciesName: string;
  eggId: string;
  rarity: Rarity;
  baseMult: number;
  mergeTier: number; // 0 = base, 1 = I, 2 = II...
  evoTier: number; // +6% per EVO tier
  xp: number;
  archetype: CreatureArchetype;
  color: number;
  equipped: boolean;
  locked: boolean;
  isNew: boolean;
}

export interface ChestDef {
  id: string;
  name: string;
  areaId: number;
  cost: number;
  areaPowerMult: number;
  color: number;
  trimColor: number;
}

export interface GearStatRoll {
  stat: 'damage' | 'hp' | 'xp' | 'coins';
  value: number;
}

export interface GearInstance {
  uid: string;
  name: string;
  slotType: string;
  areaId: number;
  rarity: Rarity;
  stats: GearStatRoll[];
  element: ElementAffix | null;
  elementBonus: number;
  equipped: boolean;
  locked: boolean;
  isNew: boolean;
}

export interface ActiveAbilityDef {
  id: 'ice_spike' | 'fireball' | 'charge' | 'boss_sword';
  name: string;
  key: string;
  cooldown: number;
  damageMult: number;
  cost: number;
  unlockArea: number;
  color: string;
  description: string;
}

export interface BoostDef {
  id: 'coins_2x' | 'xp_2x' | 'dmg_2x' | 'luck_2x';
  name: string;
  description: string;
  durationSec: number;
  costCoins: number;
  color: string;
}

export interface DailyQuestState {
  id: string;
  title: string;
  type: 'kills' | 'boss' | 'hatch' | 'chest' | 'combo' | 'evolve';
  target: number;
  progress: number;
  rewardCoins: number;
  claimed: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  stat: 'totalKills' | 'bossKills' | 'maxLevel' | 'rebirths' | 'eggsHatched' | 'chestsOpened' | 'maxCombo';
  target: number;
  rewardCoins: number;
  permBonusDesc: string;
  permAtkBonus?: number;
  permCoinBonus?: number;
  permXpBonus?: number;
}

export interface EventLogEntry {
  time: number;
  text: string;
  category: 'info' | 'rare' | 'evolution' | 'boss' | 'prestige';
}

export interface SaveState {
  version: number;
  createdAt: number;
  lastSavedAt: number;
  playerName: string;
  level: number;
  xp: number;
  bankedXp: number;
  coins: number;
  currentArea: number;
  highestAreaUnlocked: number;
  rebirths: number;
  talents: {
    atk: number;
    coins: number;
    xp: number;
    attackSpeed: number;
    petSlotsUnlocked: number; // 0..9 -> total 3..12
    gearSlotsUnlocked: number; // 0..4 -> total 3..7
    abilities: {
      ice_spike: boolean;
      fireball: boolean;
      charge: boolean;
      boss_sword: boolean;
    };
    autoBuyTalents: boolean;
  };
  activeBoosts: Record<string, number>; // boostId -> expiresAtMs
  pets: PetInstance[];
  gear: GearInstance[];
  autoSalvageRarity: Rarity | 'None';
  settings: {
    musicVolume: number;
    sfxVolume: number;
    muted: boolean;
    autoAttack: boolean;
    autoFarm: boolean;
    autoFarmArea: number;
    autoFarmTarget: AutoFarmTarget;
    autoCast: {
      ice_spike: boolean;
      fireball: boolean;
      charge: boolean;
      boss_sword: boolean;
      mythic_slam: boolean;
    };
    graphicsQuality: 'low' | 'medium' | 'high';
    showDamageNumbers: boolean;
  };
  stats: {
    totalKills: number;
    bossKills: number;
    maxLevelEver: number;
    eggsHatched: number;
    chestsOpened: number;
    maxCombo: number;
    playTimeSeconds: number;
  };
  codex: {
    species: number[];
    enemies: string[];
    pets: string[];
  };
  dailyLogin: {
    streak: number;
    lastClaimDate: string; // YYYY-MM-DD
  };
  dailyQuestsDate: string;
  dailyQuests: DailyQuestState[];
  claimedAchievements: string[];
  eventLog: EventLogEntry[];
}

export interface DerivedStats {
  damage: number;
  maxHp: number;
  xpMult: number;
  coinMult: number;
  moveSpeed: number;
  defense: number; // 0..0.85 damage reduction
  attackCooldown: number; // seconds
  luckMult: number;
  maxPetSlots: number;
  maxGearSlots: number;
  hasMythicGear: boolean;
  comboMult: number;
}
