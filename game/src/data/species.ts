import { AttackStyle, CreatureArchetype, SpeciesDef } from '../types';

const EXACT_SPECIES_0_TO_20: SpeciesDef[] = [
  { level: 0, name: 'Little Yellow', baseDamage: 10, baseMaxHp: 10, xpToNext: 100, areaTier: 1, archetype: 'fish', primaryColor: 0xfacc15, secondaryColor: 0xfef08a, accentColor: 0xf97316, scale: 0.72, attackStyle: 'bite' },
  { level: 1, name: 'Green Fish', baseDamage: 20, baseMaxHp: 20, xpToNext: 250, areaTier: 1, archetype: 'fish', primaryColor: 0x22c55e, secondaryColor: 0x86efac, accentColor: 0x10b981, scale: 0.80, attackStyle: 'bite' },
  { level: 2, name: 'Sea Turtle', baseDamage: 50, baseMaxHp: 30, xpToNext: 1000, areaTier: 1, archetype: 'turtle', primaryColor: 0x15803d, secondaryColor: 0x84cc16, accentColor: 0xfde047, scale: 0.92, attackStyle: 'bite' },
  { level: 3, name: 'Dragon Fruit Turtle', baseDamage: 100, baseMaxHp: 60, xpToNext: 3446, areaTier: 1, archetype: 'turtle', primaryColor: 0xec4899, secondaryColor: 0x4ade80, accentColor: 0xfef08a, scale: 1.0, attackStyle: 'bite' },
  { level: 4, name: 'Pufferfish', baseDamage: 200, baseMaxHp: 100, xpToNext: 8262, areaTier: 1, archetype: 'puffer', primaryColor: 0xf59e0b, secondaryColor: 0xfef3c7, accentColor: 0x78350f, scale: 1.05, attackStyle: 'bite' },
  { level: 5, name: 'Pink Fish', baseDamage: 350, baseMaxHp: 150, xpToNext: 21988, areaTier: 1, archetype: 'fish', primaryColor: 0xf472b6, secondaryColor: 0xfbcfe8, accentColor: 0xdb2777, scale: 1.12, attackStyle: 'bite' },
  { level: 6, name: 'Clownfish', baseDamage: 500, baseMaxHp: 200, xpToNext: 45574, areaTier: 1, archetype: 'fish', primaryColor: 0xf97316, secondaryColor: 0xffffff, accentColor: 0x111827, scale: 1.18, attackStyle: 'bite' },
  { level: 7, name: 'Catfish', baseDamage: 1500, baseMaxHp: 300, xpToNext: 216843, areaTier: 2, archetype: 'catfish', primaryColor: 0x64748b, secondaryColor: 0x94a3b8, accentColor: 0x38bdf8, scale: 1.25, attackStyle: 'bite' },
  { level: 8, name: 'Square Fish', baseDamage: 2250, baseMaxHp: 450, xpToNext: 389746, areaTier: 2, archetype: 'square', primaryColor: 0xeab308, secondaryColor: 0x1e293b, accentColor: 0x38bdf8, scale: 1.28, attackStyle: 'bite' },
  { level: 9, name: 'Lionfish', baseDamage: 3000, baseMaxHp: 550, xpToNext: 745153, areaTier: 2, archetype: 'lionfish', primaryColor: 0xef4444, secondaryColor: 0xfef2f2, accentColor: 0xf97316, scale: 1.34, attackStyle: 'bite' },
  { level: 10, name: 'Swordfish', baseDamage: 4250, baseMaxHp: 700, xpToNext: 1980000, areaTier: 2, archetype: 'swordfish', primaryColor: 0x0284c7, secondaryColor: 0xe0f2fe, accentColor: 0x38bdf8, scale: 1.44, attackStyle: 'bite' },
  { level: 11, name: 'Eel', baseDamage: 7000, baseMaxHp: 1250, xpToNext: 9120000, areaTier: 2, archetype: 'eel', primaryColor: 0x10b981, secondaryColor: 0xa7f3d0, accentColor: 0xfacc15, scale: 1.48, attackStyle: 'laser' },
  { level: 12, name: 'Tuna', baseDamage: 10000, baseMaxHp: 1750, xpToNext: 21310000, areaTier: 2, archetype: 'fish', primaryColor: 0x2563eb, secondaryColor: 0xdbeafe, accentColor: 0xf59e0b, scale: 1.52, attackStyle: 'bite' },
  { level: 13, name: 'Shark', baseDamage: 13500, baseMaxHp: 2500, xpToNext: 49980000, areaTier: 2, archetype: 'shark', primaryColor: 0x475569, secondaryColor: 0xe2e8f0, accentColor: 0x0ea5e9, scale: 1.65, attackStyle: 'bite' },
  { level: 14, name: 'Giant Crab', baseDamage: 49000, baseMaxHp: 4200, xpToNext: 187000000, areaTier: 3, archetype: 'crab', primaryColor: 0xdc2626, secondaryColor: 0xfca5a5, accentColor: 0xfbbf24, scale: 1.62, attackStyle: 'slam' },
  { level: 15, name: 'Large Octopus', baseDamage: 84000, baseMaxHp: 6800, xpToNext: 653100000, areaTier: 3, archetype: 'octopus', primaryColor: 0x9333ea, secondaryColor: 0xd8b4fe, accentColor: 0xf472b6, scale: 1.72, attackStyle: 'slam' },
  { level: 16, name: 'Sunfish', baseDamage: 150000, baseMaxHp: 8700, xpToNext: 2130000000, areaTier: 3, archetype: 'sunfish', primaryColor: 0x60a5fa, secondaryColor: 0xfef08a, accentColor: 0xfb923c, scale: 1.82, attackStyle: 'laser' },
  { level: 17, name: 'Dolphin', baseDamage: 270000, baseMaxHp: 11300, xpToNext: 6980000000, areaTier: 3, archetype: 'dolphin', primaryColor: 0x38bdf8, secondaryColor: 0xf0f9ff, accentColor: 0x0284c7, scale: 1.78, attackStyle: 'bite' },
  { level: 18, name: 'Batfish', baseDamage: 480000, baseMaxHp: 13950, xpToNext: 18500000000, areaTier: 3, archetype: 'batfish', primaryColor: 0x312e81, secondaryColor: 0x818cf8, accentColor: 0xec4899, scale: 1.82, attackStyle: 'laser' },
  { level: 19, name: 'Crocodile', baseDamage: 840000, baseMaxHp: 16000, xpToNext: 64700000000, areaTier: 3, archetype: 'crocodile', primaryColor: 0x166534, secondaryColor: 0x4ade80, accentColor: 0xfacc15, scale: 1.92, attackStyle: 'bite' },
  { level: 20, name: 'Anglerfish', baseDamage: 1224812, baseMaxHp: 20000, xpToNext: 144000000000, areaTier: 3, archetype: 'angler', primaryColor: 0x1e1b4b, secondaryColor: 0x4338ca, accentColor: 0x22d3ee, scale: 1.98, attackStyle: 'laser' },
];

const TIER_THEMES: Array<{
  areaTier: number;
  prefixes: string[];
  nouns: Array<{ name: string; archetype: CreatureArchetype; style: AttackStyle }>;
  colors: Array<[number, number, number]>;
}> = [
  {
    areaTier: 4,
    prefixes: ['Kelp', 'Emerald', 'Canopy', 'Moss', 'Jade', 'Verdant', 'Spore'],
    nouns: [
      { name: 'Stingray', archetype: 'batfish', style: 'laser' },
      { name: 'Barracuda', archetype: 'swordfish', style: 'bite' },
      { name: 'Moray', archetype: 'eel', style: 'bite' },
      { name: 'Grouper', archetype: 'fish', style: 'slam' },
      { name: 'Snapper', archetype: 'turtle', style: 'bite' },
      { name: 'Nautilus', archetype: 'puffer', style: 'laser' },
      { name: 'Kelp Serpent', archetype: 'eel', style: 'slam' },
    ],
    colors: [[0x059669, 0x6ee7b7, 0xfde047], [0x10b981, 0xa7f3d0, 0x38bdf8], [0x047857, 0x34d399, 0xfbbf24]],
  },
  {
    areaTier: 5,
    prefixes: ['Sunken', 'Relic', 'Gilded', 'Marble', 'Temple', 'Bronze', 'Runic'],
    nouns: [
      { name: 'Hammerhead', archetype: 'shark', style: 'bite' },
      { name: 'Guardian Crab', archetype: 'crab', style: 'slam' },
      { name: 'Oracle Squid', archetype: 'octopus', style: 'laser' },
      { name: 'Pillar Ray', archetype: 'sunfish', style: 'laser' },
      { name: 'Sentinel Eel', archetype: 'eel', style: 'bite' },
      { name: 'Aegis Turtle', archetype: 'turtle', style: 'slam' },
      { name: 'Colossus Fin', archetype: 'whale', style: 'slam' },
    ],
    colors: [[0xd97706, 0xfde68a, 0x38bdf8], [0xb45309, 0xfcd34d, 0x22d3ee], [0x92400e, 0xfef3c7, 0x60a5fa]],
  },
  {
    areaTier: 6,
    prefixes: ['Thermal', 'Magma', 'Cinder', 'Basalt', 'Sulfur', 'Pyro', 'Scalding'],
    nouns: [
      { name: 'Viperfish', archetype: 'angler', style: 'laser' },
      { name: 'Vent Crab', archetype: 'crab', style: 'slam' },
      { name: 'Ember Shark', archetype: 'shark', style: 'bite' },
      { name: 'Flare Lionfish', archetype: 'lionfish', style: 'laser' },
      { name: 'Lava Croc', archetype: 'crocodile', style: 'slam' },
      { name: 'Ash Serpent', archetype: 'eel', style: 'laser' },
      { name: 'Caldera Drake', archetype: 'dragon', style: 'slam' },
    ],
    colors: [[0xdc2626, 0xfca5a5, 0xfacc15], [0xea580c, 0xfdba74, 0xfef08a], [0x991b1b, 0xf87171, 0xf97316]],
  },
  {
    areaTier: 7,
    prefixes: ['Prism', 'Quartz', 'Crystal', 'Amethyst', 'Sapphire', 'Diamond', 'Opal'],
    nouns: [
      { name: 'Facet Fish', archetype: 'square', style: 'laser' },
      { name: 'Gem Dolphin', archetype: 'dolphin', style: 'laser' },
      { name: 'Shard Swordfish', archetype: 'swordfish', style: 'bite' },
      { name: 'Geode Turtle', archetype: 'turtle', style: 'slam' },
      { name: 'Prism Octopus', archetype: 'octopus', style: 'laser' },
      { name: 'Crystalline Shark', archetype: 'shark', style: 'slam' },
      { name: 'Aether Whale', archetype: 'whale', style: 'slam' },
    ],
    colors: [[0x7c3aed, 0xddd6fe, 0x38bdf8], [0x06b6d4, 0xa5f3fc, 0xf472b6], [0x4f46e5, 0xc7d2fe, 0x22d3ee]],
  },
  {
    areaTier: 8,
    prefixes: ['Bastion', 'Reef', 'Crimson', 'Ironclad', 'Fortress', 'Spire', 'Citadel'],
    nouns: [
      { name: 'Juggernaut Crab', archetype: 'crab', style: 'slam' },
      { name: 'Armored Catfish', archetype: 'catfish', style: 'bite' },
      { name: 'War Turtle', archetype: 'turtle', style: 'slam' },
      { name: 'Pike Lancer', archetype: 'swordfish', style: 'laser' },
      { name: 'Siege Crocodile', archetype: 'crocodile', style: 'slam' },
      { name: 'Dread Shark', archetype: 'shark', style: 'bite' },
      { name: 'Reef Titan', archetype: 'leviathan', style: 'slam' },
    ],
    colors: [[0xbe123c, 0xfda4af, 0xfbbf24], [0xe11d48, 0xfecdd3, 0x38bdf8], [0x9f1239, 0xfb7185, 0xfde047]],
  },
  {
    areaTier: 9,
    prefixes: ['Neon', 'Lumen', 'Glow', 'Biolume', 'Radiant', 'Phantom', 'Pulse'],
    nouns: [
      { name: 'Lantern Angler', archetype: 'angler', style: 'laser' },
      { name: 'Specter Squid', archetype: 'octopus', style: 'laser' },
      { name: 'Aurora Ray', archetype: 'batfish', style: 'laser' },
      { name: 'Flash Eel', archetype: 'eel', style: 'laser' },
      { name: 'Shimmer Whale', archetype: 'whale', style: 'slam' },
      { name: 'Wisp Dragon', archetype: 'dragon', style: 'laser' },
      { name: 'Lumen Leviathan', archetype: 'leviathan', style: 'slam' },
    ],
    colors: [[0x0891b2, 0x67e8f9, 0xf472b6], [0x0d9488, 0x5eead4, 0xc084fc], [0x2563eb, 0x93c5fd, 0x22d3ee]],
  },
  {
    areaTier: 10,
    prefixes: ['Frost', 'Glacier', 'Cryo', 'Arctic', 'Permafrost', 'Blizzard', 'Rime'],
    nouns: [
      { name: 'Narwhal', archetype: 'swordfish', style: 'bite' },
      { name: 'Orca', archetype: 'whale', style: 'slam' },
      { name: 'Ice Puffer', archetype: 'puffer', style: 'laser' },
      { name: 'Tundra Shark', archetype: 'shark', style: 'bite' },
      { name: 'Frostbite Crab', archetype: 'crab', style: 'slam' },
      { name: 'Glacial Serpent', archetype: 'eel', style: 'laser' },
      { name: 'Polar Wyrm', archetype: 'dragon', style: 'slam' },
    ],
    colors: [[0x0284c7, 0xbae6fd, 0xffffff], [0x38bdf8, 0xe0f2fe, 0x818cf8], [0x0369a1, 0x7dd3fc, 0x22d3ee]],
  },
  {
    areaTier: 11,
    prefixes: ['Inferno', 'Obsidian', 'Brimstone', 'Volcanic', 'Solar', 'Blazing', 'Hellfire'],
    nouns: [
      { name: 'Magma Shark', archetype: 'shark', style: 'slam' },
      { name: 'Cinder Octopus', archetype: 'octopus', style: 'laser' },
      { name: 'Forge Croc', archetype: 'crocodile', style: 'slam' },
      { name: 'Molten Angler', archetype: 'angler', style: 'laser' },
      { name: 'Phoenix Ray', archetype: 'batfish', style: 'laser' },
      { name: 'Vulcan Whale', archetype: 'whale', style: 'slam' },
      { name: 'Ignis Dragon', archetype: 'dragon', style: 'slam' },
    ],
    colors: [[0xb91c1c, 0xf97316, 0xfef08a], [0xc2410c, 0xfb923c, 0xfde047], [0x7f1d1d, 0xef4444, 0xfbbf24]],
  },
  {
    areaTier: 12,
    prefixes: ['Venom', 'Jade', 'Viridian', 'Blight', 'Acid', 'Toxin', 'Serpent'],
    nouns: [
      { name: 'Viper Eel', archetype: 'eel', style: 'laser' },
      { name: 'Plague Lionfish', archetype: 'lionfish', style: 'laser' },
      { name: 'Emerald Shark', archetype: 'shark', style: 'bite' },
      { name: 'Mire Crocodile', archetype: 'crocodile', style: 'slam' },
      { name: 'Basilisk Ray', archetype: 'sunfish', style: 'laser' },
      { name: 'Hydra Squid', archetype: 'octopus', style: 'slam' },
      { name: 'Jade Leviathan', archetype: 'leviathan', style: 'slam' },
    ],
    colors: [[0x15803d, 0x4ade80, 0xd9f99d], [0x047857, 0x34d399, 0xa3e635], [0x166534, 0x86efac, 0xfacc15]],
  },
  {
    areaTier: 13,
    prefixes: ['Bone', 'Fossil', 'Spectral', 'Wraith', 'Dread', 'Ancient', 'Crypt'],
    nouns: [
      { name: 'Mosasaur', archetype: 'crocodile', style: 'bite' },
      { name: 'Dunkleosteus', archetype: 'shark', style: 'slam' },
      { name: 'Plesiosaur', archetype: 'eel', style: 'laser' },
      { name: 'Bone Kraken', archetype: 'octopus', style: 'slam' },
      { name: 'Reaper Angler', archetype: 'angler', style: 'laser' },
      { name: 'Skeletal Whale', archetype: 'whale', style: 'slam' },
      { name: 'Graveyard Titan', archetype: 'leviathan', style: 'slam' },
    ],
    colors: [[0x475569, 0xe2e8f0, 0x38bdf8], [0x334155, 0xcbd5e1, 0xa855f7], [0x1e293b, 0x94a3b8, 0x22d3ee]],
  },
  {
    areaTier: 14,
    prefixes: ['Atlantean', 'Sovereign', 'Imperial', 'Trident', 'Royal', 'Aurelia', 'Mythic'],
    nouns: [
      { name: 'Crown Dolphin', archetype: 'dolphin', style: 'laser' },
      { name: 'Regal Swordfish', archetype: 'swordfish', style: 'laser' },
      { name: 'Gilded Shark', archetype: 'shark', style: 'slam' },
      { name: 'Palace Kraken', archetype: 'octopus', style: 'slam' },
      { name: 'Sovereign Turtle', archetype: 'turtle', style: 'slam' },
      { name: 'Imperial Dragon', archetype: 'dragon', style: 'laser' },
      { name: 'Poseidon Avatar', archetype: 'leviathan', style: 'slam' },
    ],
    colors: [[0x0284c7, 0xfbbf24, 0xe0f2fe], [0x1d4ed8, 0xfde047, 0x38bdf8], [0x0369a1, 0xf59e0b, 0x67e8f9]],
  },
  {
    areaTier: 15,
    prefixes: ['Obsidian', 'Shadow', 'Eclipse', 'Umbral', 'Nether', 'Dusk', 'Rift'],
    nouns: [
      { name: 'Nightmare Shark', archetype: 'shark', style: 'bite' },
      { name: 'Rift Angler', archetype: 'angler', style: 'laser' },
      { name: 'Shadow Kraken', archetype: 'octopus', style: 'slam' },
      { name: 'Umbral Eel', archetype: 'eel', style: 'laser' },
      { name: 'Dusk Crocodile', archetype: 'crocodile', style: 'slam' },
      { name: 'Eclipse Dragon', archetype: 'dragon', style: 'laser' },
      { name: 'Abyssal Sovereign', archetype: 'leviathan', style: 'slam' },
    ],
    colors: [[0x3b0764, 0xa855f7, 0xf43f5e], [0x1e1b4b, 0x6366f1, 0xec4899], [0x581c87, 0xc084fc, 0x38bdf8]],
  },
  {
    areaTier: 16,
    prefixes: ['Aether', 'Sky', 'Zephyr', 'Cloud', 'Seraph', 'Nimbus', 'Radiant'],
    nouns: [
      { name: 'Sky Ray', archetype: 'batfish', style: 'laser' },
      { name: 'Aether Dolphin', archetype: 'dolphin', style: 'laser' },
      { name: 'Prism Whale', archetype: 'whale', style: 'slam' },
      { name: 'Halo Sunfish', archetype: 'sunfish', style: 'laser' },
      { name: 'Seraph Shark', archetype: 'shark', style: 'slam' },
      { name: 'Zephyr Dragon', archetype: 'dragon', style: 'laser' },
      { name: 'Aether Monarch', archetype: 'cosmic', style: 'slam' },
    ],
    colors: [[0x38bdf8, 0xfef9c3, 0xf472b6], [0x60a5fa, 0xe0f2fe, 0xc084fc], [0x818cf8, 0xfef08a, 0x22d3ee]],
  },
  {
    areaTier: 17,
    prefixes: ['Tempest', 'Thunder', 'Volt', 'Cyclone', 'Storm', 'Lightning', 'Maelstrom'],
    nouns: [
      { name: 'Volt Eel', archetype: 'eel', style: 'laser' },
      { name: 'Thunder Shark', archetype: 'shark', style: 'slam' },
      { name: 'Cyclone Squid', archetype: 'octopus', style: 'laser' },
      { name: 'Spark Swordfish', archetype: 'swordfish', style: 'laser' },
      { name: 'Gale Whale', archetype: 'whale', style: 'slam' },
      { name: 'Storm Dragon', archetype: 'dragon', style: 'laser' },
      { name: 'Maelstrom God', archetype: 'leviathan', style: 'slam' },
    ],
    colors: [[0x1d4ed8, 0xfacc15, 0x38bdf8], [0x4338ca, 0x22d3ee, 0xfde047], [0x0f172a, 0x60a5fa, 0xfbbf24]],
  },
  {
    areaTier: 18,
    prefixes: ['Astral', 'Starlight', 'Comet', 'Pulsar', 'Quasar', 'Lunar', 'Solaris'],
    nouns: [
      { name: 'Comet Dolphin', archetype: 'dolphin', style: 'laser' },
      { name: 'Starlight Ray', archetype: 'batfish', style: 'laser' },
      { name: 'Pulsar Shark', archetype: 'shark', style: 'slam' },
      { name: 'Lunar Whale', archetype: 'whale', style: 'slam' },
      { name: 'Solaris Dragon', archetype: 'dragon', style: 'laser' },
      { name: 'Astral Leviathan', archetype: 'leviathan', style: 'slam' },
      { name: 'Starborn Entity', archetype: 'cosmic', style: 'slam' },
    ],
    colors: [[0x4f46e5, 0xfde047, 0x38bdf8], [0x7e22ce, 0xf472b6, 0x67e8f9], [0x1e3a8a, 0x93c5fd, 0xfbbf24]],
  },
  {
    areaTier: 19,
    prefixes: ['Nebula', 'Nova', 'Supernova', 'Galactic', 'Orion', 'Vortex', 'Stardust'],
    nouns: [
      { name: 'Nebula Squid', archetype: 'octopus', style: 'laser' },
      { name: 'Nova Shark', archetype: 'shark', style: 'slam' },
      { name: 'Galactic Whale', archetype: 'whale', style: 'slam' },
      { name: 'Vortex Eel', archetype: 'eel', style: 'laser' },
      { name: 'Orion Dragon', archetype: 'dragon', style: 'laser' },
      { name: 'Supernova Titan', archetype: 'leviathan', style: 'slam' },
      { name: 'Nebula Sovereign', archetype: 'cosmic', style: 'slam' },
    ],
    colors: [[0xc026d3, 0x38bdf8, 0xfde047], [0x9333ea, 0xf43f5e, 0x22d3ee], [0x6d28d9, 0xec4899, 0xfbbf24]],
  },
  {
    areaTier: 20,
    prefixes: ['Void', 'Singularity', 'Null', 'Entropy', 'Oblivion', 'Paradox', 'Eventide'],
    nouns: [
      { name: 'Void Stalker', archetype: 'angler', style: 'laser' },
      { name: 'Null Kraken', archetype: 'octopus', style: 'slam' },
      { name: 'Entropy Shark', archetype: 'shark', style: 'slam' },
      { name: 'Paradox Wyrm', archetype: 'dragon', style: 'laser' },
      { name: 'Oblivion Whale', archetype: 'whale', style: 'slam' },
      { name: 'Singularity Leviathan', archetype: 'leviathan', style: 'slam' },
      { name: 'Void Architect', archetype: 'cosmic', style: 'slam' },
    ],
    colors: [[0x09090b, 0xa855f7, 0xf43f5e], [0x18181b, 0xec4899, 0x22d3ee], [0x1e1b4b, 0xc084fc, 0xfbbf24]],
  },
  {
    areaTier: 21,
    prefixes: ['Celestial', 'Eternal', 'Omniscient', 'Genesis', 'Transcendent', 'Primordial', 'Infinity'],
    nouns: [
      { name: 'Seraphim Whale', archetype: 'whale', style: 'slam' },
      { name: 'Genesis Dragon', archetype: 'dragon', style: 'laser' },
      { name: 'Eternal Leviathan', archetype: 'leviathan', style: 'slam' },
      { name: 'Chronos Serpent', archetype: 'eel', style: 'laser' },
      { name: 'Aurelia Phoenix', archetype: 'cosmic', style: 'laser' },
      { name: 'Primordial Godfish', archetype: 'cosmic', style: 'slam' },
      { name: 'Infinity Leviathan', archetype: 'cosmic', style: 'slam' },
    ],
    colors: [[0xfbbf24, 0xffffff, 0x38bdf8], [0xf43f5e, 0xfef08a, 0xc084fc], [0x22d3ee, 0xffffff, 0xfbbf24]],
  },
];

function buildAllSpecies(): SpeciesDef[] {
  const list: SpeciesDef[] = [...EXACT_SPECIES_0_TO_20];
  let prevDamage = list[20].baseDamage;
  let prevHp = list[20].baseMaxHp;
  let prevXp = list[20].xpToNext;

  let lvl = 21;
  for (let t = 0; t < TIER_THEMES.length; t++) {
    const theme = TIER_THEMES[t];
    const count = t === TIER_THEMES.length - 1 ? 10 : 8; // spans LV 21..167 (168 stages total)
    for (let i = 0; i < count; i++) {
      const nounObj = theme.nouns[i % theme.nouns.length];
      const prefix = theme.prefixes[i % theme.prefixes.length];
      const palette = theme.colors[i % theme.colors.length];
      const isAreaJump = i === 0;
      const dmgGrowth = isAreaJump ? 2.15 : 1.52;
      const hpGrowth = isAreaJump ? 1.65 : 1.32;
      const xpGrowth = isAreaJump ? 2.65 : 1.88;

      prevDamage = Math.round(prevDamage * dmgGrowth);
      prevHp = Math.round(prevHp * hpGrowth);
      prevXp = Math.round(prevXp * xpGrowth);

      list.push({
        level: lvl,
        name: `${prefix} ${nounObj.name}`,
        baseDamage: prevDamage,
        baseMaxHp: prevHp,
        xpToNext: prevXp,
        areaTier: theme.areaTier,
        archetype: nounObj.archetype,
        primaryColor: palette[0],
        secondaryColor: palette[1],
        accentColor: palette[2],
        scale: Math.min(3.4, 2.0 + (lvl - 20) * 0.011),
        attackStyle: nounObj.style,
      });
      lvl++;
    }
  }
  return list;
}

export const SPECIES_LIST: SpeciesDef[] = buildAllSpecies();
export const MAX_SPECIES_LEVEL = SPECIES_LIST.length - 1;

export function getSpecies(level: number): SpeciesDef {
  const clamped = Math.max(0, Math.min(MAX_SPECIES_LEVEL, Math.floor(level)));
  return SPECIES_LIST[clamped];
}
