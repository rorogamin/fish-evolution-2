import { DailyQuestState, SaveState } from '../types';
import { todayKey } from '../utils/format';

export const SAVE_STORAGE_KEY = 'fish_evolution_2_save_v1';

export function generateDailyQuests(areaTier = 1): DailyQuestState[] {
  const scale = Math.pow(3.5, Math.max(0, areaTier - 1));
  return [
    { id: 'dq_kills', title: 'Hunt 25 Sea Creatures or Food', type: 'kills', target: 25, progress: 0, rewardCoins: Math.round(180 * scale), claimed: false },
    { id: 'dq_boss', title: 'Defeat 2 Area Bosses', type: 'boss', target: 2, progress: 0, rewardCoins: Math.round(500 * scale), claimed: false },
    { id: 'dq_combo', title: 'Reach a 10× Kill Combo', type: 'combo', target: 10, progress: 0, rewardCoins: Math.round(300 * scale), claimed: false },
    { id: 'dq_hatch', title: 'Hatch 3 Pet Eggs', type: 'hatch', target: 3, progress: 0, rewardCoins: Math.round(250 * scale), claimed: false },
  ];
}

export function createDefaultSave(): SaveState {
  const now = Date.now();
  const today = todayKey();
  return {
    version: 1,
    createdAt: now,
    lastSavedAt: now,
    playerName: 'Apex Swimmer',
    level: 0,
    xp: 0,
    bankedXp: 0,
    coins: 0,
    currentArea: 1,
    highestAreaUnlocked: 1,
    rebirths: 0,
    talents: {
      atk: 0,
      coins: 0,
      xp: 0,
      attackSpeed: 0,
      petSlotsUnlocked: 0,
      gearSlotsUnlocked: 0,
      abilities: {
        ice_spike: false,
        fireball: false,
        charge: false,
        boss_sword: false,
      },
      autoBuyTalents: false,
    },
    activeBoosts: {},
    pets: [],
    gear: [],
    autoSalvageRarity: 'None',
    settings: {
      musicVolume: 0.55,
      sfxVolume: 0.75,
      muted: false,
      autoAttack: false,
      autoFarm: false,
      autoFarmArea: 1,
      autoFarmTarget: 'everything',
      autoCast: {
        ice_spike: false,
        fireball: false,
        charge: false,
        boss_sword: false,
        mythic_slam: false,
      },
      graphicsQuality: 'high',
      showDamageNumbers: true,
    },
    stats: {
      totalKills: 0,
      bossKills: 0,
      maxLevelEver: 0,
      eggsHatched: 0,
      chestsOpened: 0,
      maxCombo: 0,
      playTimeSeconds: 0,
    },
    codex: {
      species: [0],
      enemies: [],
      pets: [],
    },
    dailyLogin: {
      streak: 0,
      lastClaimDate: '',
    },
    dailyQuestsDate: today,
    dailyQuests: generateDailyQuests(1),
    claimedAchievements: [],
    eventLog: [
      { time: now, text: 'Welcome to FISH EVOLUTION 2! Swim, hunt, and evolve across 21 underwater realms.', category: 'info' },
    ],
  };
}

export class SaveManager {
  public hasExistingSave(): boolean {
    try {
      return localStorage.getItem(SAVE_STORAGE_KEY) !== null;
    } catch {
      return false;
    }
  }

  public load(): { state: SaveState; offlineSeconds: number } {
    const def = createDefaultSave();
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return { state: def, offlineSeconds: 0 };
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      const merged = this.mergeWithDefault(def, parsed);

      const today = todayKey();
      if (merged.dailyQuestsDate !== today) {
        merged.dailyQuestsDate = today;
        merged.dailyQuests = generateDailyQuests(merged.highestAreaUnlocked);
      }

      const elapsed = Math.max(0, Math.floor((Date.now() - (merged.lastSavedAt || Date.now())) / 1000));
      return { state: merged, offlineSeconds: elapsed };
    } catch {
      return { state: def, offlineSeconds: 0 };
    }
  }

  public save(state: SaveState): void {
    try {
      state.lastSavedAt = Date.now();
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota or private mode
    }
  }

  public deleteSave(): SaveState {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // Ignore
    }
    return createDefaultSave();
  }

  public exportSave(state: SaveState): string {
    state.lastSavedAt = Date.now();
    return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
  }

  public importSave(encoded: string): SaveState | null {
    try {
      const trimmed = encoded.trim();
      const jsonStr = trimmed.startsWith('{')
        ? trimmed
        : decodeURIComponent(escape(atob(trimmed)));
      const parsed = JSON.parse(jsonStr) as Partial<SaveState>;
      if (typeof parsed.level !== 'number' || typeof parsed.coins !== 'number') {
        return null;
      }
      const merged = this.mergeWithDefault(createDefaultSave(), parsed);
      this.save(merged);
      return merged;
    } catch {
      return null;
    }
  }

  private mergeWithDefault(def: SaveState, parsed: Partial<SaveState>): SaveState {
    return {
      ...def,
      ...parsed,
      talents: {
        ...def.talents,
        ...(parsed.talents || {}),
        abilities: {
          ...def.talents.abilities,
          ...(parsed.talents?.abilities || {}),
        },
      },
      settings: {
        ...def.settings,
        ...(parsed.settings || {}),
        autoCast: {
          ...def.settings.autoCast,
          ...(parsed.settings?.autoCast || {}),
        },
      },
      stats: { ...def.stats, ...(parsed.stats || {}) },
      codex: {
        species: Array.isArray(parsed.codex?.species) ? parsed.codex.species : def.codex.species,
        enemies: Array.isArray(parsed.codex?.enemies) ? parsed.codex.enemies : def.codex.enemies,
        pets: Array.isArray(parsed.codex?.pets) ? parsed.codex.pets : def.codex.pets,
      },
      dailyLogin: { ...def.dailyLogin, ...(parsed.dailyLogin || {}) },
      pets: Array.isArray(parsed.pets) ? parsed.pets : [],
      gear: Array.isArray(parsed.gear) ? parsed.gear : [],
      dailyQuests: Array.isArray(parsed.dailyQuests) && parsed.dailyQuests.length > 0 ? parsed.dailyQuests : def.dailyQuests,
      claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
      eventLog: Array.isArray(parsed.eventLog) ? parsed.eventLog.slice(0, 60) : def.eventLog,
    };
  }
}
