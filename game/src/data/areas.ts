import { AreaDef, AreaEntityDef, CreatureArchetype, FoodArchetype } from '../types';

const AREA_1: AreaDef = {
  id: 1,
  name: 'Shallow Waters',
  subtitle: 'Sunlit Coral Reef — Starting Grounds',
  unlockLevel: 0,
  waterColor: 0x0b6fa4,
  fogColor: 0x0e7eb3,
  fogDensity: 0.0085,
  seabedColor: 0xd9c28c,
  seabedAccent: 0xb89f68,
  ambientLight: 0x9be7ff,
  sunColor: 0xfff8dc,
  sunIntensity: 1.55,
  causticTint: 0x7dd3fc,
  hasVerticality: false,
  hasHazards: false,
  arenaRadius: 56,
  eggTierIndex: 0,
  chestTierIndex: -1,
  entities: [
    { id: 'a1_pink_coral', name: 'Pink Coral', kind: 'food', spawnCount: 4, maxHp: 25, baseDamage: 0, xpReward: 5, coinReward: 1, archetype: 'coral_pink', primaryColor: 0xf472b6, secondaryColor: 0xfbcfe8, accentColor: 0xdb2777, scale: 1.0, respawnSeconds: 5 },
    { id: 'a1_blue_coral', name: 'Blue Coral', kind: 'food', spawnCount: 4, maxHp: 50, baseDamage: 0, xpReward: 10, coinReward: 1, archetype: 'coral_blue', primaryColor: 0x38bdf8, secondaryColor: 0xbae6fd, accentColor: 0x0284c7, scale: 1.05, respawnSeconds: 5 },
    { id: 'a1_lv0_fish', name: 'LV 0 Fish', kind: 'enemy', spawnCount: 4, maxHp: 100, baseDamage: 5, xpReward: 20, coinReward: 2, archetype: 'fish', primaryColor: 0xfacc15, secondaryColor: 0xfef08a, accentColor: 0xf97316, scale: 0.9, respawnSeconds: 5, aggroRange: 13, speed: 5.5 },
    { id: 'a1_lv1_fish', name: 'LV 1 Fish', kind: 'enemy', spawnCount: 5, maxHp: 280, baseDamage: 10, xpReward: 80, coinReward: 5, archetype: 'fish', primaryColor: 0x22c55e, secondaryColor: 0x86efac, accentColor: 0x15803d, scale: 1.05, respawnSeconds: 5, aggroRange: 14, speed: 6.2 },
    { id: 'a1_branchy_coral', name: 'Branchy Coral', kind: 'food', spawnCount: 1, maxHp: 1500, baseDamage: 0, xpReward: 200, coinReward: 10, archetype: 'coral_branchy', primaryColor: 0xa855f7, secondaryColor: 0xe9d5ff, accentColor: 0xf472b6, scale: 1.5, respawnSeconds: 5 },
    { id: 'a1_lv2_turtle', name: 'LV 2 Sea Turtle', kind: 'enemy', spawnCount: 2, maxHp: 2000, baseDamage: 20, xpReward: 500, coinReward: 20, archetype: 'turtle', primaryColor: 0x15803d, secondaryColor: 0x84cc16, accentColor: 0xfde047, scale: 1.35, respawnSeconds: 5, aggroRange: 15, speed: 5.8 },
    { id: 'a1_seagrass', name: 'Sea Grass', kind: 'food', spawnCount: 2, maxHp: 3000, baseDamage: 0, xpReward: 350, coinReward: 15, archetype: 'seagrass', primaryColor: 0x10b981, secondaryColor: 0x6ee7b7, accentColor: 0x059669, scale: 1.45, respawnSeconds: 5 },
    { id: 'a1_boss_clownfish', name: 'Boss Clownfish', kind: 'boss', spawnCount: 1, maxHp: 6000, baseDamage: 35, xpReward: 2000, coinReward: 50, archetype: 'fish', primaryColor: 0xf97316, secondaryColor: 0xffffff, accentColor: 0x111827, scale: 2.6, respawnSeconds: 30, aggroRange: 20, speed: 7.2 },
  ],
};

const AREA_2: AreaDef = {
  id: 2,
  name: 'Deeper Waters',
  subtitle: 'Twilight Shelf — Predators Awaken',
  unlockLevel: 7,
  waterColor: 0x083d6b,
  fogColor: 0x0a4270,
  fogDensity: 0.0095,
  seabedColor: 0x6b7c8f,
  seabedAccent: 0x475569,
  ambientLight: 0x60a5fa,
  sunColor: 0xbae6fd,
  sunIntensity: 1.25,
  causticTint: 0x38bdf8,
  hasVerticality: false,
  hasHazards: false,
  arenaRadius: 62,
  eggTierIndex: 1,
  chestTierIndex: 0,
  entities: [
    { id: 'a2_flat_pink_coral', name: 'Flat Pink Coral', kind: 'food', spawnCount: 3, maxHp: 25000, baseDamage: 0, xpReward: 9843, coinReward: 150, archetype: 'coral_flat', primaryColor: 0xf472b6, secondaryColor: 0xfda4af, accentColor: 0xbe185d, scale: 1.35, respawnSeconds: 5 },
    { id: 'a2_lv3_dragon_turtle', name: 'LV 3 Dragon Turtle', kind: 'enemy', spawnCount: 3, maxHp: 50000, baseDamage: 50, xpReward: 27542, coinReward: 250, archetype: 'turtle', primaryColor: 0xec4899, secondaryColor: 0x4ade80, accentColor: 0xfef08a, scale: 1.4, respawnSeconds: 5, aggroRange: 15, speed: 6.8 },
    { id: 'a2_seashell', name: 'Seashell', kind: 'food', spawnCount: 2, maxHp: 145000, baseDamage: 0, xpReward: 61743, coinReward: 400, archetype: 'seashell', primaryColor: 0xfef3c7, secondaryColor: 0xfbcfe8, accentColor: 0xfbbf24, scale: 1.45, respawnSeconds: 5 },
    { id: 'a2_pufferfish', name: 'Pufferfish Enemy', kind: 'enemy', spawnCount: 3, maxHp: 246000, baseDamage: 80, xpReward: 124357, coinReward: 600, archetype: 'puffer', primaryColor: 0xf59e0b, secondaryColor: 0xfef3c7, accentColor: 0x78350f, scale: 1.5, respawnSeconds: 5, aggroRange: 16, speed: 7.0 },
    { id: 'a2_large_orange_coral', name: 'Large Orange Coral', kind: 'food', spawnCount: 2, maxHp: 799600, baseDamage: 0, xpReward: 315257, coinReward: 750, archetype: 'coral_orange', primaryColor: 0xf97316, secondaryColor: 0xfdba74, accentColor: 0xea580c, scale: 1.65, respawnSeconds: 5 },
    { id: 'a2_lv5_pink_fish', name: 'LV 5 Pink Fish', kind: 'enemy', spawnCount: 3, maxHp: 1440000, baseDamage: 130, xpReward: 781266, coinReward: 1150, archetype: 'fish', primaryColor: 0xf472b6, secondaryColor: 0xfbcfe8, accentColor: 0xdb2777, scale: 1.55, respawnSeconds: 5, aggroRange: 17, speed: 7.8 },
    { id: 'a2_boss_shark', name: 'Boss Shark', kind: 'boss', spawnCount: 1, maxHp: 3200000, baseDamage: 200, xpReward: 2130000, coinReward: 2000, archetype: 'shark', primaryColor: 0x475569, secondaryColor: 0xe2e8f0, accentColor: 0xef4444, scale: 3.0, respawnSeconds: 30, aggroRange: 23, speed: 8.5 },
  ],
};

const AREA_3: AreaDef = {
  id: 3,
  name: 'Abyssal Trench',
  subtitle: 'Bioluminescent Chasm — Crushing Depths',
  unlockLevel: 14,
  waterColor: 0x05142e,
  fogColor: 0x071936,
  fogDensity: 0.011,
  seabedColor: 0x1e293b,
  seabedAccent: 0x0f172a,
  ambientLight: 0x3b82f6,
  sunColor: 0x67e8f9,
  sunIntensity: 0.95,
  causticTint: 0x22d3ee,
  hasVerticality: true,
  hasHazards: false,
  arenaRadius: 68,
  eggTierIndex: 2,
  chestTierIndex: 1,
  entities: [
    { id: 'a3_jellyfish', name: 'Deep Sea Jellyfish', kind: 'food', spawnCount: 2, maxHp: 8472150, baseDamage: 0, xpReward: 2148900, coinReward: 14500, archetype: 'jellyfish', primaryColor: 0xc084fc, secondaryColor: 0x38bdf8, accentColor: 0xf472b6, scale: 1.55, respawnSeconds: 5 },
    { id: 'a3_lv6_clownfish', name: 'LV 6 Clownfish', kind: 'enemy', spawnCount: 2, maxHp: 24817450, baseDamage: 320, xpReward: 6842100, coinReward: 28400, archetype: 'fish', primaryColor: 0xf97316, secondaryColor: 0xffffff, accentColor: 0x1e1b4b, scale: 1.55, respawnSeconds: 5, aggroRange: 17, speed: 8.2 },
    { id: 'a3_giant_isopod', name: 'Giant Isopod', kind: 'food', spawnCount: 2, maxHp: 58924300, baseDamage: 0, xpReward: 16743800, coinReward: 49600, archetype: 'isopod', primaryColor: 0x94a3b8, secondaryColor: 0xcbd5e1, accentColor: 0x38bdf8, scale: 1.65, respawnSeconds: 5 },
    { id: 'a3_lv7_catfish', name: 'LV 7 Catfish', kind: 'enemy', spawnCount: 2, maxHp: 114680200, baseDamage: 540, xpReward: 34912400, coinReward: 84500, archetype: 'catfish', primaryColor: 0x64748b, secondaryColor: 0x94a3b8, accentColor: 0x22d3ee, scale: 1.65, respawnSeconds: 5, aggroRange: 18, speed: 8.5 },
    { id: 'a3_seadevil', name: 'Black Seadevil Angler', kind: 'food', spawnCount: 2, maxHp: 248319800, baseDamage: 0, xpReward: 82415700, coinReward: 135000, archetype: 'seadevil', primaryColor: 0x1e1b4b, secondaryColor: 0x4338ca, accentColor: 0x22d3ee, scale: 1.75, respawnSeconds: 5 },
    { id: 'a3_lv8_square', name: 'LV 8 Square Fish', kind: 'enemy', spawnCount: 2, maxHp: 492840150, baseDamage: 860, xpReward: 174913500, coinReward: 225000, archetype: 'square', primaryColor: 0xeab308, secondaryColor: 0x1e293b, accentColor: 0xf43f5e, scale: 1.7, respawnSeconds: 5, aggroRange: 19, speed: 8.8 },
    { id: 'a3_boss_megalodon', name: 'Megalodon Alpha', kind: 'boss', spawnCount: 1, maxHp: 1284716000, baseDamage: 1650, xpReward: 642890000, coinReward: 650000, archetype: 'shark', primaryColor: 0x1e293b, secondaryColor: 0x94a3b8, accentColor: 0x22d3ee, scale: 3.5, respawnSeconds: 30, aggroRange: 25, speed: 9.2 },
  ],
};

interface AreaBlueprint {
  id: number;
  name: string;
  subtitle: string;
  unlockLevel: number;
  waterColor: number;
  fogColor: number;
  seabedColor: number;
  seabedAccent: number;
  ambientLight: number;
  sunColor: number;
  causticTint: number;
  hazardColor: number;
  foods: Array<[string, FoodArchetype, number]>;
  enemies: Array<[string, CreatureArchetype, number]>;
  boss: [string, CreatureArchetype, number];
}

const AREAS_4_TO_21_SPECS: AreaBlueprint[] = [
  { id: 4, name: 'Kelp Cathedral', subtitle: 'Towering Emerald Seaweed Forest', unlockLevel: 21, waterColor: 0x064e3b, fogColor: 0x065f46, seabedColor: 0x14532d, seabedAccent: 0x052e16, ambientLight: 0x34d399, sunColor: 0xa7f3d0, causticTint: 0x6ee7b7, hazardColor: 0x10b981, foods: [['Kelp Bulb', 'kelp_orb', 0x34d399], ['Emerald Frond', 'seagrass', 0x10b981], ['Jade Coral', 'coral_branchy', 0x059669]], enemies: [['Canopy Barracuda', 'swordfish', 0x10b981], ['Emerald Moray', 'eel', 0x047857], ['Kelp Stalker', 'shark', 0x065f46]], boss: ['Elder Kelp Serpent', 'leviathan', 0x34d399] },
  { id: 5, name: 'Sunken Ruins', subtitle: 'Ancient Submerged Marble Temple', unlockLevel: 28, waterColor: 0x164e63, fogColor: 0x155e75, seabedColor: 0x78716c, seabedAccent: 0x44403c, ambientLight: 0xfde68a, sunColor: 0xfef3c7, causticTint: 0xfbbf24, hazardColor: 0xf59e0b, foods: [['Relic Amphora', 'seashell', 0xf59e0b], ['Gilded Coral', 'coral_flat', 0xfbbf24], ['Runic Pearl', 'crystal', 0x38bdf8]], enemies: [['Temple Hammerhead', 'shark', 0xb45309], ['Marble Crab', 'crab', 0xd97706], ['Oracle Squid', 'octopus', 0x0284c7]], boss: ['Guardian Colossus', 'leviathan', 0xfbbf24] },
  { id: 6, name: 'Thermal Vents', subtitle: 'Scalding Magma Chimneys', unlockLevel: 35, waterColor: 0x450a0a, fogColor: 0x7f1d1d, seabedColor: 0x292524, seabedAccent: 0x7c2d12, ambientLight: 0xf97316, sunColor: 0xfdba74, causticTint: 0xef4444, hazardColor: 0xf97316, foods: [['Thermal Clam', 'thermal_clam', 0xf97316], ['Sulfur Spore', 'coral_orange', 0xfacc15], ['Magma Geode', 'crystal', 0xef4444]], enemies: [['Cinder Viperfish', 'angler', 0xdc2626], ['Basalt Crab', 'crab', 0xea580c], ['Lava Crocodile', 'crocodile', 0xb91c1c]], boss: ['Pyroclast Hydra', 'dragon', 0xf97316] },
  { id: 7, name: 'Crystal Cavern', subtitle: 'Refracting Prism Grotto', unlockLevel: 42, waterColor: 0x2e1065, fogColor: 0x3b0764, seabedColor: 0x312e81, seabedAccent: 0x1e1b4b, ambientLight: 0xc084fc, sunColor: 0x67e8f9, causticTint: 0xa855f7, hazardColor: 0xc084fc, foods: [['Quartz Cluster', 'crystal', 0x38bdf8], ['Amethyst Bloom', 'star_bloom', 0xc084fc], ['Prism Shell', 'seashell', 0xf472b6]], enemies: [['Facet Fish', 'square', 0x7c3aed], ['Shard Swordfish', 'swordfish', 0x06b6d4], ['Prism Octopus', 'octopus', 0xa855f7]], boss: ['Diamond Leviathan', 'leviathan', 0x67e8f9] },
  { id: 8, name: 'Coral Fortress', subtitle: 'Crimson Bastion of the Reef', unlockLevel: 49, waterColor: 0x4c0519, fogColor: 0x881337, seabedColor: 0x500724, seabedAccent: 0x881337, ambientLight: 0xfda4af, sunColor: 0xfecdd3, causticTint: 0xf43f5e, hazardColor: 0xe11d48, foods: [['Crimson Coral', 'coral_pink', 0xf43f5e], ['Spire Anemone', 'coral_branchy', 0xe11d48], ['Bastion Pearl', 'void_pearl', 0xfbbf24]], enemies: [['Ironclad Crab', 'crab', 0xbe123c], ['War Turtle', 'turtle', 0x9f1239], ['Dread Shark', 'shark', 0xe11d48]], boss: ['Reef Emperor', 'dragon', 0xf43f5e] },
  { id: 9, name: 'Bioluminescent Depths', subtitle: 'Neon Trench of Living Light', unlockLevel: 56, waterColor: 0x042f2e, fogColor: 0x134e4a, seabedColor: 0x0f172a, seabedAccent: 0x115e59, ambientLight: 0x2dd4bf, sunColor: 0x67e8f9, causticTint: 0x22d3ee, hazardColor: 0x22d3ee, foods: [['Neon Jelly', 'jellyfish', 0x22d3ee], ['Lumen Bloom', 'star_bloom', 0xf472b6], ['Glow Seadevil', 'seadevil', 0x2dd4bf]], enemies: [['Lantern Angler', 'angler', 0x0891b2], ['Aurora Ray', 'batfish', 0xc084fc], ['Flash Eel', 'eel', 0x22d3ee]], boss: ['Lumen Sovereign', 'leviathan', 0x2dd4bf] },
  { id: 10, name: 'Frozen Fjord', subtitle: 'Sub-Zero Glacial Canyon', unlockLevel: 63, waterColor: 0x0c4a6e, fogColor: 0x075985, seabedColor: 0xbae6fd, seabedAccent: 0x38bdf8, ambientLight: 0xe0f2fe, sunColor: 0xffffff, causticTint: 0x7dd3fc, hazardColor: 0x38bdf8, foods: [['Cryo Crystal', 'crystal', 0x7dd3fc], ['Frost Kelp', 'seagrass', 0x38bdf8], ['Glacier Clam', 'thermal_clam', 0xe0f2fe]], enemies: [['Arctic Narwhal', 'swordfish', 0x0284c7], ['Frostbite Crab', 'crab', 0x38bdf8], ['Tundra Orca', 'whale', 0x0f172a]], boss: ['Permafrost Wyrm', 'dragon', 0x7dd3fc] },
  { id: 11, name: 'Volcanic Caldera', subtitle: 'Molten Seafloor Furnace', unlockLevel: 70, waterColor: 0x431407, fogColor: 0x7c2d12, seabedColor: 0x1c1917, seabedAccent: 0x9a3412, ambientLight: 0xfb923c, sunColor: 0xfde047, causticTint: 0xf97316, hazardColor: 0xef4444, foods: [['Brimstone Node', 'coral_orange', 0xf97316], ['Obsidian Shell', 'seashell', 0xef4444], ['Solar Ember', 'star_bloom', 0xfde047]], enemies: [['Magma Shark', 'shark', 0xb91c1c], ['Cinder Kraken', 'octopus', 0xea580c], ['Forge Crocodile', 'crocodile', 0xc2410c]], boss: ['Ignis World-Eater', 'dragon', 0xfde047] },
  { id: 12, name: 'Emerald Trench', subtitle: 'Venomous Jade Chasm', unlockLevel: 77, waterColor: 0x052e16, fogColor: 0x14532d, seabedColor: 0x064e3b, seabedAccent: 0x166534, ambientLight: 0x4ade80, sunColor: 0xbef264, causticTint: 0x22c55e, hazardColor: 0x84cc16, foods: [['Toxin Bulb', 'kelp_orb', 0x84cc16], ['Viridian Coral', 'coral_branchy', 0x22c55e], ['Acid Jelly', 'jellyfish', 0xa3e635]], enemies: [['Viper Eel', 'eel', 0x15803d], ['Plague Lionfish', 'lionfish', 0x84cc16], ['Hydra Squid', 'octopus', 0x16a34a]], boss: ['Jade Basilisk', 'leviathan', 0x4ade80] },
  { id: 13, name: 'Leviathan Graveyard', subtitle: 'Fossilized Titan Bones', unlockLevel: 84, waterColor: 0x0f172a, fogColor: 0x1e293b, seabedColor: 0x334155, seabedAccent: 0x0f172a, ambientLight: 0x94a3b8, sunColor: 0xcbd5e1, causticTint: 0x38bdf8, hazardColor: 0xa855f7, foods: [['Fossil Isopod', 'isopod', 0xcbd5e1], ['Spectral Jelly', 'jellyfish', 0x818cf8], ['Crypt Pearl', 'void_pearl', 0x38bdf8]], enemies: [['Bone Mosasaur', 'crocodile', 0x64748b], ['Dunkleosteus', 'shark', 0x475569], ['Bone Kraken', 'octopus', 0x94a3b8]], boss: ['Ancient Dreadnought', 'leviathan', 0xcbd5e1] },
  { id: 14, name: 'Sunken Atlantis', subtitle: 'Golden Spire of the Sea Kings', unlockLevel: 91, waterColor: 0x0c4a6e, fogColor: 0x0369a1, seabedColor: 0x1e3a8a, seabedAccent: 0xb45309, ambientLight: 0xfde047, sunColor: 0x7dd3fc, causticTint: 0xfbbf24, hazardColor: 0xfbbf24, foods: [['Royal Pearl', 'void_pearl', 0xfbbf24], ['Aurelia Coral', 'coral_flat', 0x38bdf8], ['Trident Crystal', 'crystal', 0xfde047]], enemies: [['Regal Swordfish', 'swordfish', 0x0284c7], ['Gilded Shark', 'shark', 0xf59e0b], ['Palace Kraken', 'octopus', 0x1d4ed8]], boss: ['Poseidon Sentinel', 'cosmic', 0xfbbf24] },
  { id: 15, name: 'Obsidian Rift', subtitle: 'Shadow Tear Beneath the Crust', unlockLevel: 98, waterColor: 0x1e1b4b, fogColor: 0x2e1065, seabedColor: 0x09090b, seabedAccent: 0x3b0764, ambientLight: 0xa855f7, sunColor: 0xf43f5e, causticTint: 0xc084fc, hazardColor: 0xf43f5e, foods: [['Umbral Coral', 'coral_branchy', 0x9333ea], ['Eclipse Shell', 'seashell', 0xf43f5e], ['Rift Seadevil', 'seadevil', 0xa855f7]], enemies: [['Nightmare Shark', 'shark', 0x581c87], ['Rift Angler', 'angler', 0xf43f5e], ['Eclipse Dragon', 'dragon', 0x7c3aed]], boss: ['Abyssal Overlord', 'leviathan', 0xf43f5e] },
  { id: 16, name: 'Aether Reef', subtitle: 'Weightless Floating Sky-Ocean', unlockLevel: 105, waterColor: 0x1e3a8a, fogColor: 0x3b82f6, seabedColor: 0x60a5fa, seabedAccent: 0xe0f2fe, ambientLight: 0xfef9c3, sunColor: 0xffffff, causticTint: 0x93c5fd, hazardColor: 0x60a5fa, foods: [['Cloud Bloom', 'star_bloom', 0xe0f2fe], ['Halo Crystal', 'crystal', 0xfef08a], ['Aether Jelly', 'jellyfish', 0x93c5fd]], enemies: [['Sky Ray', 'batfish', 0x38bdf8], ['Seraph Shark', 'shark', 0x818cf8], ['Zephyr Dragon', 'dragon', 0xf472b6]], boss: ['Aether Seraph', 'cosmic', 0xfef08a] },
  { id: 17, name: 'Storm Maelstrom', subtitle: 'Electrified Vortex of the Deep', unlockLevel: 112, waterColor: 0x0f172a, fogColor: 0x1e3a8a, seabedColor: 0x1e293b, seabedAccent: 0x1d4ed8, ambientLight: 0x60a5fa, sunColor: 0xfacc15, causticTint: 0x38bdf8, hazardColor: 0xfacc15, foods: [['Volt Orb', 'kelp_orb', 0xfacc15], ['Thunder Crystal', 'crystal', 0x38bdf8], ['Storm Jelly', 'jellyfish', 0x818cf8]], enemies: [['Volt Eel', 'eel', 0xfacc15], ['Thunder Shark', 'shark', 0x2563eb], ['Storm Dragon', 'dragon', 0x38bdf8]], boss: ['Maelstrom Sovereign', 'leviathan', 0xfacc15] },
  { id: 18, name: 'Astral Sea', subtitle: 'Constellation Currents Beyond', unlockLevel: 120, waterColor: 0x172554, fogColor: 0x1e1b4b, seabedColor: 0x0f172a, seabedAccent: 0x312e81, ambientLight: 0x818cf8, sunColor: 0xfde047, causticTint: 0x60a5fa, hazardColor: 0x818cf8, foods: [['Starlight Bloom', 'star_bloom', 0xfde047], ['Lunar Pearl', 'void_pearl', 0x93c5fd], ['Comet Crystal', 'crystal', 0x38bdf8]], enemies: [['Pulsar Shark', 'shark', 0x4f46e5], ['Lunar Whale', 'whale', 0x60a5fa], ['Solaris Dragon', 'dragon', 0xfbbf24]], boss: ['Astral Empress', 'cosmic', 0xfde047] },
  { id: 19, name: 'Nebula Abyss', subtitle: 'Iridescent Cosmic Nursery', unlockLevel: 130, waterColor: 0x3b0764, fogColor: 0x4a044e, seabedColor: 0x1e1b4b, seabedAccent: 0x701a75, ambientLight: 0xe879f9, sunColor: 0x38bdf8, causticTint: 0xf472b6, hazardColor: 0xe879f9, foods: [['Nebula Jelly', 'jellyfish', 0xe879f9], ['Supernova Core', 'star_bloom', 0xf43f5e], ['Stardust Pearl', 'void_pearl', 0x22d3ee]], enemies: [['Nova Shark', 'shark', 0xc026d3], ['Galactic Whale', 'whale', 0x9333ea], ['Orion Dragon', 'dragon', 0x38bdf8]], boss: ['Nebula Leviathan', 'cosmic', 0xe879f9] },
  { id: 20, name: 'Void Horizon', subtitle: 'Edge of the Singularity', unlockLevel: 145, waterColor: 0x09090b, fogColor: 0x18181b, seabedColor: 0x09090b, seabedAccent: 0x3b0764, ambientLight: 0xc084fc, sunColor: 0xf43f5e, causticTint: 0xa855f7, hazardColor: 0xf43f5e, foods: [['Void Pearl', 'void_pearl', 0xa855f7], ['Entropy Crystal', 'crystal', 0xf43f5e], ['Null Seadevil', 'seadevil', 0xec4899]], enemies: [['Null Kraken', 'octopus', 0x7c3aed], ['Entropy Shark', 'shark', 0xf43f5e], ['Paradox Wyrm', 'dragon', 0xc084fc]], boss: ['Singularity Monarch', 'cosmic', 0xf43f5e] },
  { id: 21, name: 'Celestial Ocean', subtitle: 'Transcendent Pinnacle of Evolution', unlockLevel: 159, waterColor: 0x1e3a8a, fogColor: 0x312e81, seabedColor: 0xfef3c7, seabedAccent: 0xfbbf24, ambientLight: 0xffffff, sunColor: 0xfef08a, causticTint: 0xfbbf24, hazardColor: 0xfbbf24, foods: [['Genesis Bloom', 'star_bloom', 0xfef08a], ['Infinity Pearl', 'void_pearl', 0x38bdf8], ['Celestial Crystal', 'crystal', 0xf472b6]], enemies: [['Seraphim Whale', 'whale', 0xfbbf24], ['Genesis Dragon', 'dragon', 0x38bdf8], ['Eternal Leviathan', 'leviathan', 0xf43f5e]], boss: ['Infinity God-Leviathan', 'cosmic', 0xfef08a] },
];

function buildAreas(): AreaDef[] {
  const result: AreaDef[] = [AREA_1, AREA_2, AREA_3];

  // Scale smoothly from Area 3's Megalodon Alpha stats
  let baseHp = 1.284716e9;
  let baseDmg = 1650;
  let baseXp = 6.4289e8;
  let baseCoins = 650000;

  for (const spec of AREAS_4_TO_21_SPECS) {
    // Each area jumps by a strong exponential factor so progression feels thrilling
    const areaHpStart = baseHp * 4.5;
    const areaDmgStart = baseDmg * 2.1;
    const areaXpStart = baseXp * 5.2;
    const areaCoinsStart = baseCoins * 3.8;

    const entities: AreaEntityDef[] = [];

    // 3 Food tiers + 3 Enemy tiers interleaved like Areas 1-3
    const tierMultipliers = [1, 3.2, 10.5, 28, 72, 185];
    const dmgMultipliers = [0, 1.0, 0, 1.85, 0, 3.2];

    for (let i = 0; i < 3; i++) {
      const [fName, fArch, fCol] = spec.foods[i];
      const fIdx = i * 2;
      entities.push({
        id: `a${spec.id}_food_${i}`,
        name: fName,
        kind: 'food',
        spawnCount: 3,
        maxHp: Math.round(areaHpStart * tierMultipliers[fIdx]),
        baseDamage: 0,
        xpReward: Math.round(areaXpStart * tierMultipliers[fIdx] * 0.42),
        coinReward: Math.round(areaCoinsStart * tierMultipliers[fIdx] * 0.35),
        archetype: fArch,
        primaryColor: fCol,
        secondaryColor: spec.ambientLight,
        accentColor: spec.sunColor,
        scale: 1.45 + i * 0.22,
        respawnSeconds: 5,
      });

      const [eName, eArch, eCol] = spec.enemies[i];
      const eIdx = i * 2 + 1;
      entities.push({
        id: `a${spec.id}_enemy_${i}`,
        name: eName,
        kind: 'enemy',
        spawnCount: 3,
        maxHp: Math.round(areaHpStart * tierMultipliers[eIdx]),
        baseDamage: Math.round(areaDmgStart * dmgMultipliers[eIdx]),
        xpReward: Math.round(areaXpStart * tierMultipliers[eIdx] * 0.55),
        coinReward: Math.round(areaCoinsStart * tierMultipliers[eIdx] * 0.48),
        archetype: eArch,
        primaryColor: eCol,
        secondaryColor: spec.sunColor,
        accentColor: spec.hazardColor,
        scale: 1.55 + i * 0.25,
        respawnSeconds: 5,
        aggroRange: 18 + i * 1.5,
        speed: 8.5 + i * 0.6,
      });
    }

    // Area Boss
    const [bName, bArch, bCol] = spec.boss;
    const bossHp = Math.round(areaHpStart * 480);
    const bossDmg = Math.round(areaDmgStart * 6.5);
    const bossXp = Math.round(areaXpStart * 320);
    const bossCoins = Math.round(areaCoinsStart * 240);

    entities.push({
      id: `a${spec.id}_boss`,
      name: bName,
      kind: 'boss',
      spawnCount: 1,
      maxHp: bossHp,
      baseDamage: bossDmg,
      xpReward: bossXp,
      coinReward: bossCoins,
      archetype: bArch,
      primaryColor: bCol,
      secondaryColor: spec.sunColor,
      accentColor: spec.hazardColor,
      scale: 3.6,
      respawnSeconds: 30,
      aggroRange: 26,
      speed: 9.8,
    });

    baseHp = bossHp;
    baseDmg = bossDmg;
    baseXp = bossXp;
    baseCoins = bossCoins;

    result.push({
      id: spec.id,
      name: spec.name,
      subtitle: spec.subtitle,
      unlockLevel: spec.unlockLevel,
      waterColor: spec.waterColor,
      fogColor: spec.fogColor,
      fogDensity: 0.0095,
      seabedColor: spec.seabedColor,
      seabedAccent: spec.seabedAccent,
      ambientLight: spec.ambientLight,
      sunColor: spec.sunColor,
      sunIntensity: 1.15,
      causticTint: spec.causticTint,
      hasVerticality: spec.id >= 4,
      hasHazards: spec.id >= 5,
      hazardColor: spec.hazardColor,
      arenaRadius: 68 + Math.min(24, (spec.id - 3) * 1.5),
      entities,
      eggTierIndex: Math.min(24, spec.id - 1),
      chestTierIndex: spec.id - 2,
    });
  }

  return result;
}

export const AREAS: AreaDef[] = buildAreas();

export function getArea(areaId: number): AreaDef {
  return AREAS[Math.max(0, Math.min(AREAS.length - 1, areaId - 1))];
}
