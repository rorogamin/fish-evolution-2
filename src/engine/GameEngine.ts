import * as THREE from 'three';
import { AREAS, getArea } from '../data/areas';
import { ACTIVE_ABILITIES, CHESTS, EGGS, REBIRTH_TIERS } from '../data/progression';
import { getSpecies, MAX_SPECIES_LEVEL } from '../data/species';
import { AudioManager } from '../systems/AudioManager';
import { SaveManager } from '../systems/SaveManager';
import { calculateDerivedStats, getTalentCost } from '../systems/StatsCalculator';
import {
  AreaDef,
  AreaEntityDef,
  CreatureArchetype,
  DerivedStats,
  FoodArchetype,
  SaveState,
} from '../types';
import { formatNumber } from '../utils/format';
import {
  AnimatedCreatureRig,
  buildAreaEnvironment,
  createAreaGate,
  createCreatureMesh,
  createFoodMesh,
  createHealthBarSprite,
  createInteractivePedestal,
  createRebirthPodium,
  EnvironmentRig,
  GateRig,
  PodiumRig,
  updateEntityHealthBarSprite,
} from './MeshFactory';

export interface WorldEntity {
  uid: string;
  def: AreaEntityDef;
  rig: AnimatedCreatureRig;
  hpSprite: THREE.Sprite;
  hp: number;
  maxHp: number;
  spawnPos: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotY: number;
  alive: boolean;
  respawnTimer: number;
  attackCooldown: number;
  hitFlashTimer: number;
  patrolAngle: number;
  patrolTimer: number;
  chillTimer: number;
}

interface VfxItem {
  mesh: THREE.Object3D;
  life: number;
  maxLife: number;
  update: (dt: number, progress: number) => void;
}

interface AreaHazard {
  mesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  x: number;
  z: number;
  radius: number;
  timer: number;
  warnDuration: number;
  activeDuration: number;
  didDamage: boolean;
}

export interface NearbyInteractable {
  kind: 'rebirth' | 'egg' | 'chest' | 'next_gate' | 'prev_gate';
  label: string;
  sublabel: string;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  stats: DerivedStats;
  comboCount: number;
  comboTimer: number;
  activeBoss: { name: string; hp: number; maxHp: number } | null;
  abilityCooldowns: Record<string, number>;
  nearby: NearbyInteractable | null;
  area: AreaDef;
  playerPos: { x: number; z: number };
  minimapEntities: Array<{ x: number; z: number; kind: string }>;
}

export class GameEngine {
  private container: HTMLElement;
  private floatingContainer: HTMLElement;
  public state: SaveState;
  public audio: AudioManager;
  public saveManager: SaveManager;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private playerLight: THREE.PointLight;

  private envRig: EnvironmentRig | null = null;
  private podiumRig: PodiumRig | null = null;
  private nextGateRig: GateRig | null = null;
  private prevGateRig: GateRig | null = null;
  private eggPedestal: THREE.Group | null = null;
  private chestPedestal: THREE.Group | null = null;

  private podiumPos = new THREE.Vector3(-14, 0, -10);
  private eggPos = new THREE.Vector3(13, 0, -9);
  private chestPos = new THREE.Vector3(16, 0, 2);
  private nextGatePos = new THREE.Vector3(0, 0, -48);
  private prevGatePos = new THREE.Vector3(0, 0, 48);

  private playerRig!: AnimatedCreatureRig;
  private playerPos = new THREE.Vector3(0, 3.2, 8);
  private playerRotY = Math.PI;
  private playerHp = 10;
  private playerHitFlash = 0;
  private playerAttackTimer = 0;
  private playerAttackAnimTimer = 0;
  private playerAttackAnimDuration = 0.30;
  private playerAttackSide = 1;
  private playerChargeTimer = 0;
  private playerChargeDir = new THREE.Vector3();

  private petRigs: Array<{ uid: string; rig: AnimatedCreatureRig; pos: THREE.Vector3 }> = [];
  private entities: WorldEntity[] = [];
  private vfxList: VfxItem[] = [];
  private hazards: AreaHazard[] = [];
  private hazardSpawnTimer = 4;

  // Input & Camera
  private keys: Set<string> = new Set();
  private camYaw = 0;
  private camPitch = 0.42;
  private camDist = 20;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private clickedTargetUid: string | null = null;

  // Combat & Loops
  private comboCount = 0;
  private comboTimer = 0;
  private abilityCooldowns: Record<string, number> = {
    ice_spike: 0,
    fireball: 0,
    charge: 0,
    boss_sword: 0,
    mythic_slam: 0,
  };

  private isTitleScreen = true;
  private isPausedModal = false;
  private titleAngle = 0;
  private animTime = 0;
  private lastFrameTime = performance.now();
  private autoSaveTimer = 0;
  private autoBuyTimer = 0;
  private hudEmitTimer = 0;
  private rafId = 0;

  // Callbacks to UI
  public onHudUpdate?: (snap: HudSnapshot) => void;
  public onStateChanged?: () => void;
  public onInteractRequest?: (kind: NearbyInteractable['kind']) => void;
  public onToast?: (msg: string, tone?: 'info' | 'gold' | 'danger' | 'epic') => void;

  constructor(
    container: HTMLElement,
    floatingContainer: HTMLElement,
    state: SaveState,
    audio: AudioManager,
    saveManager: SaveManager
  ) {
    this.container = container;
    this.floatingContainer = floatingContainer;
    this.state = state;
    this.audio = audio;
    this.saveManager = saveManager;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 420);

    this.hemiLight = new THREE.HemisphereLight(0x9be7ff, 0x1e293b, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff8dc, 1.45);
    this.sunLight.position.set(28, 65, 24);
    this.scene.add(this.sunLight);

    this.playerLight = new THREE.PointLight(0x38bdf8, 1.4, 24);
    this.scene.add(this.playerLight);

    this.rebuildPlayerMesh();
    this.rebuildPetMeshes();
    this.loadArea(this.state.currentArea);
    this.healPlayerFull();

    this.bindEvents();
    this.loop();
  }

  public setTitleScreenMode(active: boolean): void {
    this.isTitleScreen = active;
    if (!active) {
      this.audio.startMusic();
      this.healPlayerFull();
    }
  }

  public setModalOpen(open: boolean): void {
    this.isPausedModal = open;
    if (open) this.keys.clear();
  }

  public replaceState(newState: SaveState): void {
    this.state = newState;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.clickedTargetUid = null;
    this.rebuildPlayerMesh();
    this.rebuildPetMeshes();
    this.loadArea(this.state.currentArea);
    this.healPlayerFull();
    this.onStateChanged?.();
  }

  public getDerivedStats(): DerivedStats {
    return calculateDerivedStats(this.state, this.comboCount);
  }

  public healPlayerFull(): void {
    const stats = this.getDerivedStats();
    this.playerHp = stats.maxHp;
  }

  public addLog(text: string, category: 'info' | 'rare' | 'evolution' | 'boss' | 'prestige' = 'info'): void {
    this.state.eventLog.unshift({ time: Date.now(), text, category });
    if (this.state.eventLog.length > 60) this.state.eventLog.pop();
  }

  public rebuildPlayerMesh(): void {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.group);
    }
    const sp = getSpecies(this.state.level);
    this.playerRig = createCreatureMesh(
      sp.archetype,
      sp.primaryColor,
      sp.secondaryColor,
      sp.accentColor,
      sp.scale,
      false
    );
    this.playerRig.group.position.copy(this.playerPos);
    this.playerRig.group.rotation.y = this.playerRotY;
    this.scene.add(this.playerRig.group);
  }

  public rebuildPetMeshes(): void {
    for (const p of this.petRigs) {
      this.scene.remove(p.rig.group);
    }
    this.petRigs = [];
    const equipped = this.state.pets.filter((p) => p.equipped);
    equipped.forEach((pet, idx) => {
      const rig = createCreatureMesh(pet.archetype, pet.color, 0xffffff, pet.color, 0.42, false);
      const offsetAngle = (idx / Math.max(1, equipped.length)) * Math.PI * 2;
      const pos = new THREE.Vector3(
        this.playerPos.x + Math.cos(offsetAngle) * 3.5,
        this.playerPos.y + 0.4,
        this.playerPos.z + Math.sin(offsetAngle) * 3.5
      );
      rig.group.position.copy(pos);
      this.scene.add(rig.group);
      this.petRigs.push({ uid: pet.uid, rig, pos });
    });
  }

  public loadArea(areaId: number): void {
    const area = getArea(areaId);
    this.state.currentArea = area.id;
    this.state.settings.autoFarmArea = area.id;
    this.clickedTargetUid = null;

    // Clear previous area objects
    if (this.envRig) this.scene.remove(this.envRig.group);
    if (this.podiumRig) this.scene.remove(this.podiumRig.group);
    if (this.nextGateRig) this.scene.remove(this.nextGateRig.group);
    if (this.prevGateRig) this.scene.remove(this.prevGateRig.group);
    if (this.eggPedestal) this.scene.remove(this.eggPedestal);
    if (this.chestPedestal) this.scene.remove(this.chestPedestal);

    for (const e of this.entities) {
      this.scene.remove(e.rig.group);
      this.scene.remove(e.hpSprite);
    }
    this.entities = [];

    for (const h of this.hazards) {
      this.scene.remove(h.mesh);
    }
    this.hazards = [];

    // Update Underwater Lighting & Fog
    this.scene.background = new THREE.Color(area.waterColor);
    this.scene.fog = new THREE.FogExp2(area.fogColor, area.fogDensity);
    this.hemiLight.color.setHex(area.ambientLight);
    this.hemiLight.groundColor.setHex(area.seabedAccent);
    this.sunLight.color.setHex(area.sunColor);
    this.sunLight.intensity = area.sunIntensity;

    const highQuality = this.state.settings.graphicsQuality !== 'low';
    this.envRig = buildAreaEnvironment(area, highQuality);
    this.scene.add(this.envRig.group);

    // Landmarks placement scaled to arena radius
    const r = area.arenaRadius;
    this.podiumPos.set(-r * 0.28, 0, r * 0.22);
    this.podiumRig = createRebirthPodium();
    this.podiumRig.group.position.copy(this.podiumPos);
    this.scene.add(this.podiumRig.group);

    // Egg Pedestal
    const eggDef = EGGS[Math.min(EGGS.length - 1, area.eggTierIndex)];
    this.eggPos.set(r * 0.26, 0, r * 0.22);
    this.eggPedestal = createInteractivePedestal(
      'egg',
      eggDef.name,
      `${formatNumber(eggDef.cost)} Coins • [E]`,
      eggDef.color
    );
    this.eggPedestal.position.copy(this.eggPos);
    this.scene.add(this.eggPedestal);

    // Equipment Chest Pedestal (Area 2+)
    if (area.chestTierIndex >= 0) {
      const chestDef = CHESTS[area.chestTierIndex];
      this.chestPos.set(r * 0.34, 0, r * 0.02);
      this.chestPedestal = createInteractivePedestal(
        'chest',
        chestDef.name,
        `${formatNumber(chestDef.cost)} Coins • [E]`,
        chestDef.trimColor
      );
      this.chestPedestal.position.copy(this.chestPos);
      this.scene.add(this.chestPedestal);
    } else {
      this.chestPedestal = null;
    }

    // Next Area Gate
    if (area.id < AREAS.length) {
      const nextArea = getArea(area.id + 1);
      const unlocked = this.state.level >= nextArea.unlockLevel || this.state.highestAreaUnlocked >= nextArea.id;
      this.nextGatePos.set(0, 0, -r * 0.88);
      this.nextGateRig = createAreaGate(nextArea.name, nextArea.unlockLevel, unlocked);
      this.nextGateRig.group.position.copy(this.nextGatePos);
      this.scene.add(this.nextGateRig.group);
    } else {
      this.nextGateRig = null;
    }

    // Prev Area Gate
    if (area.id > 1) {
      const prevArea = getArea(area.id - 1);
      this.prevGatePos.set(0, 0, r * 0.88);
      this.prevGateRig = createAreaGate(`Back: ${prevArea.name}`, 0, true);
      this.prevGateRig.group.position.copy(this.prevGatePos);
      this.prevGateRig.group.rotation.y = Math.PI;
      this.scene.add(this.prevGateRig.group);
    } else {
      this.prevGateRig = null;
    }

    // Spawn player at safe hub center
    this.playerPos.set(0, 3.2, r * 0.32);
    this.playerRotY = Math.PI;
    this.playerRig.group.position.copy(this.playerPos);

    // Spawn all area entities (exact spawnCounts from blueprint!)
    let entityCounter = 0;
    const totalEntities = area.entities.reduce((s, e) => s + e.spawnCount, 0);

    for (const def of area.entities) {
      for (let i = 0; i < def.spawnCount; i++) {
        let sx = 0;
        let sz = 0;
        let sy = def.kind === 'food' ? 1.1 : 3.4;

        if (def.kind === 'boss') {
          // Dedicated Boss Sanctuary in the northern arena
          sx = 0;
          sz = -r * 0.52;
          sy = 4.6;
        } else {
          // Distribute nicely across hunting zones avoiding the hub spawn & boss zone
          const angle = ((entityCounter + 0.5) / Math.max(1, totalEntities - 1)) * Math.PI * 2;
          const distFactor = def.kind === 'food' ? 0.34 + (i % 3) * 0.14 : 0.48 + (i % 3) * 0.12;
          sx = Math.cos(angle) * r * distFactor;
          sz = Math.sin(angle) * r * distFactor - r * 0.1;
          // Keep clear of spawn hub
          if (Math.hypot(sx, sz - r * 0.32) < 12) {
            sz -= 15;
          }
          // Elevate some entities onto platforms in vertical areas
          if (area.hasVerticality && this.envRig.platforms.length > 0 && entityCounter % 3 === 0) {
            const plat = this.envRig.platforms[entityCounter % this.envRig.platforms.length];
            sx = plat.x + (Math.random() - 0.5) * 4;
            sz = plat.z + (Math.random() - 0.5) * 4;
            sy = plat.y + (def.kind === 'food' ? 0.9 : 2.8);
          }
        }

        const rig =
          def.kind === 'food'
            ? createFoodMesh(def.archetype as FoodArchetype, def.primaryColor, def.secondaryColor, def.accentColor, def.scale)
            : createCreatureMesh(
                def.archetype as CreatureArchetype,
                def.primaryColor,
                def.secondaryColor,
                def.accentColor,
                def.scale,
                def.kind === 'boss'
              );

        const spawnPos = new THREE.Vector3(sx, sy, sz);
        rig.group.position.copy(spawnPos);
        this.scene.add(rig.group);

        const hpSprite = createHealthBarSprite();
        hpSprite.position.set(sx, sy + def.scale * 1.45 + 1.1, sz);
        updateEntityHealthBarSprite(hpSprite, def.name, def.maxHp, def.maxHp, def.kind === 'boss', def.kind === 'food');
        this.scene.add(hpSprite);

        this.entities.push({
          uid: `${def.id}_${i}`,
          def,
          rig,
          hpSprite,
          hp: def.maxHp,
          maxHp: def.maxHp,
          spawnPos: spawnPos.clone(),
          pos: spawnPos.clone(),
          vel: new THREE.Vector3(),
          rotY: Math.random() * Math.PI * 2,
          alive: true,
          respawnTimer: 0,
          attackCooldown: 0.6 + Math.random() * 0.8,
          hitFlashTimer: 0,
          patrolAngle: Math.random() * Math.PI * 2,
          patrolTimer: 1 + Math.random() * 3,
          chillTimer: 0,
        });
        entityCounter++;
      }
    }

    this.onStateChanged?.();
  }

  public refreshGateStatus(): void {
    const area = getArea(this.state.currentArea);
    if (area.id >= AREAS.length || !this.nextGateRig) return;
    const nextArea = getArea(area.id + 1);
    const shouldBeUnlocked =
      this.state.level >= nextArea.unlockLevel || this.state.highestAreaUnlocked >= nextArea.id;
    if (shouldBeUnlocked && !this.nextGateRig.unlocked) {
      this.scene.remove(this.nextGateRig.group);
      this.nextGateRig = createAreaGate(nextArea.name, nextArea.unlockLevel, true);
      this.nextGateRig.group.position.copy(this.nextGatePos);
      this.scene.add(this.nextGateRig.group);
      this.onToast?.(`Area ${nextArea.id}: ${nextArea.name} Unlocked!`, 'gold');
    }
  }

  public triggerManualAttack(): void {
    if (this.isTitleScreen || this.isPausedModal) return;
    if (this.playerAttackTimer > 0) return;
    this.performPlayerAttack();
  }

  public castAbility(abilityId: 'ice_spike' | 'fireball' | 'charge' | 'boss_sword' | 'mythic_slam'): boolean {
    if (this.isTitleScreen) return false;
    const stats = this.getDerivedStats();

    if (abilityId === 'mythic_slam') {
      if (!stats.hasMythicGear) return false;
      if ((this.abilityCooldowns['mythic_slam'] ?? 0) > 0) return false;
      this.abilityCooldowns['mythic_slam'] = 12;
      this.audio.playChime('ability');
      this.spawnShockwave(this.playerPos, 18, 0xf43f5e);
      const dmg = stats.damage * 14;
      for (const e of this.entities) {
        if (e.alive && e.pos.distanceTo(this.playerPos) <= 19) {
          this.damageEntity(e, dmg, '#f43f5e');
        }
      }
      this.spawnFloatingText(this.playerPos, 'MYTHIC SLAM!', '#f43f5e', true);
      return true;
    }

    const def = ACTIVE_ABILITIES.find((a) => a.id === abilityId);
    if (!def || !this.state.talents.abilities[abilityId]) return false;
    if ((this.abilityCooldowns[abilityId] ?? 0) > 0) return false;

    this.abilityCooldowns[abilityId] = def.cooldown;
    this.audio.playChime('ability');

    const forward = new THREE.Vector3(Math.sin(this.playerRotY), 0, Math.cos(this.playerRotY)).normalize();
    const dmg = stats.damage * def.damageMult;

    if (abilityId === 'ice_spike') {
      this.spawnBeamVfx(this.playerPos, forward, 20, 0x38bdf8, 0.45);
      for (const e of this.entities) {
        if (!e.alive) continue;
        const toE = e.pos.clone().sub(this.playerPos);
        const dist = toE.length();
        if (dist <= 21 && toE.normalize().dot(forward) > 0.55) {
          e.chillTimer = 3.5;
          this.damageEntity(e, dmg, '#38bdf8');
        }
      }
    } else if (abilityId === 'fireball') {
      const targetPos = this.playerPos.clone().addScaledVector(forward, 13);
      this.spawnShockwave(targetPos, 12, 0xf97316);
      for (const e of this.entities) {
        if (e.alive && e.pos.distanceTo(targetPos) <= 13) {
          this.damageEntity(e, dmg, '#f97316');
        }
      }
    } else if (abilityId === 'charge') {
      this.playerChargeTimer = 0.42;
      this.playerChargeDir.copy(forward);
      this.spawnShockwave(this.playerPos, 7, 0x22c55e);
      for (const e of this.entities) {
        if (e.alive && e.pos.distanceTo(this.playerPos) <= 14) {
          this.damageEntity(e, dmg, '#22c55e');
        }
      }
    } else if (abilityId === 'boss_sword') {
      // Pick strongest alive enemy in range (prioritizing Boss)
      let best: WorldEntity | null = null;
      for (const e of this.entities) {
        if (!e.alive) continue;
        if (e.pos.distanceTo(this.playerPos) > 28) continue;
        if (!best || e.maxHp > best.maxHp) best = e;
      }
      if (best) {
        this.spawnSwordSlashVfx(best.pos);
        this.damageEntity(best, dmg, '#fde047');
      } else {
        this.spawnSwordSlashVfx(this.playerPos.clone().addScaledVector(forward, 8));
      }
    }

    return true;
  }

  public performRebirth(): boolean {
    if (this.state.rebirths >= REBIRTH_TIERS.length) return false;
    const nextTier = REBIRTH_TIERS[this.state.rebirths];
    if (this.state.level < nextTier.requiredLevel) return false;

    this.state.rebirths += 1;
    this.state.level = 0;
    this.state.xp = 0;
    this.state.bankedXp = 0;
    this.state.currentArea = 1;
    this.comboCount = 0;
    this.comboTimer = 0;

    this.audio.playChime('rebirth');
    this.addLog(`REBIRTH #${this.state.rebirths} complete! Permanent buffs: ${nextTier.label}`, 'prestige');
    this.onToast?.(`REBIRTH #${this.state.rebirths}! (${nextTier.label})`, 'gold');

    this.rebuildPlayerMesh();
    this.loadArea(1);
    this.healPlayerFull();
    this.spawnShockwave(this.playerPos, 16, 0xfbbf24);
    this.saveManager.save(this.state);
    this.onStateChanged?.();
    return true;
  }

  private performPlayerAttack(): void {
    const stats = this.getDerivedStats();
    const species = getSpecies(this.state.level);
    this.playerAttackTimer = stats.attackCooldown;
    this.playerAttackAnimDuration =
      species.archetype === 'turtle' || species.archetype === 'octopus' || species.archetype === 'puffer'
        ? 0.36
        : 0.28;
    this.playerAttackAnimTimer = this.playerAttackAnimDuration;
    this.playerAttackSide *= -1;
    this.audio.playAttack();

    const forward = new THREE.Vector3(Math.sin(this.playerRotY), 0, Math.cos(this.playerRotY)).normalize();
    let hitAny = false;

    if (species.attackStyle === 'laser') {
      const reach = 15 + species.scale * 2.2;
      this.spawnBeamVfx(this.playerPos, forward, reach, species.accentColor, 0.24);
      for (const e of this.entities) {
        if (!e.alive) continue;
        const toE = e.pos.clone().sub(this.playerPos);
        const dist = toE.length();
        const hitRad = e.def.scale * 1.45 + 1.8;
        if (dist <= reach + hitRad && (dist < hitRad + 2 || toE.normalize().dot(forward) > 0.65)) {
          this.damageEntity(e, stats.damage, '#38bdf8');
          hitAny = true;
        }
      }
    } else if (species.attackStyle === 'slam') {
      const radius = 9.5 + species.scale * 1.8;
      this.spawnShockwave(this.playerPos, radius, species.accentColor);
      for (const e of this.entities) {
        if (!e.alive) continue;
        if (e.pos.distanceTo(this.playerPos) <= radius + e.def.scale * 1.3) {
          this.damageEntity(e, stats.damage, '#c084fc');
          hitAny = true;
        }
      }
    } else {
      // Bite / Forward chomp zone
      const reach = 5.4 + species.scale * 1.65;
      this.spawnBiteVfx(this.playerPos.clone().addScaledVector(forward, reach * 0.55), species.accentColor);
      for (const e of this.entities) {
        if (!e.alive) continue;
        const toE = e.pos.clone().sub(this.playerPos);
        const dist = toE.length();
        const hitRad = e.def.scale * 1.55 + 1.6;
        if (dist <= reach + hitRad && (dist < hitRad + 1.8 || toE.normalize().dot(forward) > 0.25)) {
          this.damageEntity(e, stats.damage, '#ffffff');
          hitAny = true;
        }
      }
    }

    if (hitAny) {
      this.audio.playHit();
    }
  }

  private getAreaDifficultyTuning(): { dmgDealtFactor: number; enemyDmgMult: number; xpFactor: number } {
    const a = this.state.currentArea;
    if (a <= 1) return { dmgDealtFactor: 1.0, enemyDmgMult: 1.0, xpFactor: 1.0 }; // Area 1 untouched
    if (a === 2) return { dmgDealtFactor: 0.45, enemyDmgMult: 1.85, xpFactor: 0.62 }; // Area 2 ~3x harder
    return { dmgDealtFactor: 0.22, enemyDmgMult: 2.75, xpFactor: 0.40 }; // Area 3+ ~10x harder
  }

  private damageEntity(e: WorldEntity, amount: number, color = '#ffffff'): void {
    if (!e.alive) return;
    const { dmgDealtFactor } = this.getAreaDifficultyTuning();
    const effectiveDmg = Math.max(1, amount * dmgDealtFactor);
    e.hp = Math.max(0, e.hp - effectiveDmg);
    e.hitFlashTimer = 0.14;
    updateEntityHealthBarSprite(e.hpSprite, e.def.name, e.hp, e.maxHp, e.def.kind === 'boss', e.def.kind === 'food');

    if (this.state.settings.showDamageNumbers) {
      this.spawnFloatingText(
        e.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, e.def.scale + 1, (Math.random() - 0.5) * 1.4)),
        `-${formatNumber(effectiveDmg)}`,
        color
      );
    }

    // Small knockback for enemies
    if (e.def.kind !== 'food') {
      const push = e.pos.clone().sub(this.playerPos).setY(0).normalize();
      e.pos.addScaledVector(push, 0.55);
    }

    if (e.hp <= 0) {
      this.handleEntityDeath(e);
    }
  }

  private handleEntityDeath(e: WorldEntity): void {
    e.alive = false;
    e.respawnTimer = e.def.respawnSeconds;
    e.rig.group.visible = false;
    e.hpSprite.visible = false;
    if (this.clickedTargetUid === e.uid) this.clickedTargetUid = null;

    this.audio.playDeath();
    this.spawnBurstParticles(e.pos, e.def.primaryColor, e.def.kind === 'boss' ? 24 : 12);

    // Combo system: 6-second window, up to 10x
    this.comboCount += 1;
    this.comboTimer = 6.0;
    if (this.comboCount > this.state.stats.maxCombo) {
      this.state.stats.maxCombo = this.comboCount;
    }

    const stats = this.getDerivedStats();
    const { xpFactor } = this.getAreaDifficultyTuning();
    const xpGain = Math.max(1, Math.round(e.def.xpReward * stats.xpMult * stats.comboMult * xpFactor));
    const coinGain = Math.round(e.def.coinReward * stats.coinMult * stats.comboMult);

    this.state.coins += coinGain;
    this.grantXp(xpGain);

    // Restore player to full HP on kill!
    this.healPlayerFull();

    // Level up equipped pets slightly (EVO tier every 25 kills per tier)
    for (const pet of this.state.pets) {
      if (!pet.equipped) continue;
      pet.xp += 1;
      const req = 25 * (pet.evoTier + 1);
      if (pet.xp >= req) {
        pet.xp -= req;
        pet.evoTier += 1;
      }
    }

    // Stats & Codex
    this.state.stats.totalKills += 1;
    if (e.def.kind === 'boss') {
      this.state.stats.bossKills += 1;
      this.addLog(`Defeated Boss ${e.def.name}! (+${formatNumber(xpGain)} XP, +${formatNumber(coinGain)} Coins)`, 'boss');
      this.onToast?.(`BOSS DEFEATED: ${e.def.name}!`, 'gold');
    }
    if (!this.state.codex.enemies.includes(e.def.name)) {
      this.state.codex.enemies.push(e.def.name);
    }

    // Update Daily Quests
    for (const q of this.state.dailyQuests) {
      if (q.claimed) continue;
      if (q.type === 'kills') q.progress = Math.min(q.target, q.progress + 1);
      else if (q.type === 'boss' && e.def.kind === 'boss') q.progress = Math.min(q.target, q.progress + 1);
      else if (q.type === 'combo') q.progress = Math.min(q.target, Math.max(q.progress, this.comboCount));
    }

    this.spawnFloatingText(
      e.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
      `+${formatNumber(xpGain)} XP  +${formatNumber(coinGain)} 🪙`,
      '#fde047',
      e.def.kind === 'boss'
    );

    this.onStateChanged?.();
  }

  public grantXp(amount: number): void {
    if (amount <= 0) return;
    if (this.state.level >= MAX_SPECIES_LEVEL) {
      this.state.bankedXp += amount;
      return;
    }

    this.state.xp += amount;
    let evolved = false;
    while (this.state.level < MAX_SPECIES_LEVEL) {
      const sp = getSpecies(this.state.level);
      if (this.state.xp >= sp.xpToNext) {
        this.state.xp -= sp.xpToNext;
        this.state.level += 1;
        evolved = true;
        if (this.state.level > this.state.stats.maxLevelEver) {
          this.state.stats.maxLevelEver = this.state.level;
        }
        if (!this.state.codex.species.includes(this.state.level)) {
          this.state.codex.species.push(this.state.level);
        }
        // Check area unlocks
        for (const a of AREAS) {
          if (this.state.level >= a.unlockLevel && a.id > this.state.highestAreaUnlocked) {
            this.state.highestAreaUnlocked = a.id;
            this.addLog(`Unlocked Area ${a.id}: ${a.name}!`, 'rare');
          }
        }
      } else {
        break;
      }
    }

    if (this.state.level >= MAX_SPECIES_LEVEL && this.state.xp > 0) {
      this.state.bankedXp += this.state.xp;
      this.state.xp = 0;
    }

    if (evolved) {
      const newSp = getSpecies(this.state.level);
      this.rebuildPlayerMesh();
      this.healPlayerFull();
      this.refreshGateStatus();
      this.audio.playChime('evolve');
      this.spawnShockwave(this.playerPos, 11, newSp.accentColor);
      this.spawnFloatingText(this.playerPos.clone().add(new THREE.Vector3(0, 3, 0)), `EVOLVED: ${newSp.name}!`, '#38bdf8', true);
      this.addLog(`Evolved to LV ${newSp.level} ${newSp.name}!`, 'evolution');
      this.onToast?.(`EVOLVED to LV ${newSp.level} ${newSp.name}!`, 'epic');
    }
  }

  private damagePlayer(rawAmount: number): void {
    const stats = this.getDerivedStats();
    const mitigated = Math.max(1, rawAmount * (1 - stats.defense));
    this.playerHp = Math.max(0, this.playerHp - mitigated);
    this.playerHitFlash = 0.16;
    this.audio.playHit();

    if (this.state.settings.showDamageNumbers) {
      this.spawnFloatingText(this.playerPos.clone().add(new THREE.Vector3(0, 2.2, 0)), `-${formatNumber(mitigated)}`, '#f43f5e');
    }

    if (this.playerHp <= 0) {
      // Safe respawn at area hub with full HP (no loss of anything)
      const area = getArea(this.state.currentArea);
      this.audio.playDeath();
      this.playerPos.set(0, 3.2, area.arenaRadius * 0.32);
      this.healPlayerFull();
      this.comboCount = 0;
      this.comboTimer = 0;
      this.spawnShockwave(this.playerPos, 8, 0x38bdf8);
      this.onToast?.('Respawned safely at the Reef Hub — full HP restored!', 'info');
    }
  }

  private getGroundHeight(x: number, z: number): number {
    let base = Math.sin(x * 0.08) * Math.cos(z * 0.08) * 1.15;
    if (this.envRig) {
      for (const p of this.envRig.platforms) {
        if (Math.hypot(x - p.x, z - p.z) <= p.radius + 1.2) {
          base = Math.max(base, p.y);
        }
      }
    }
    return base;
  }

  private getNearbyInteractable(): NearbyInteractable | null {
    const area = getArea(this.state.currentArea);
    if (this.playerPos.distanceTo(this.podiumPos) < 9.5) {
      const nextReb = REBIRTH_TIERS[this.state.rebirths];
      return {
        kind: 'rebirth',
        label: 'Rebirth Podium',
        sublabel: nextReb
          ? `Press [E] • Next: Rebirth #${nextReb.tier} (LV ${nextReb.requiredLevel})`
          : 'Press [E] • Max Rebirths Reached!',
      };
    }
    if (this.playerPos.distanceTo(this.eggPos) < 7.5) {
      return { kind: 'egg', label: 'Pet Egg Pedestal', sublabel: 'Press [E] to Hatch Pets' };
    }
    if (this.chestPedestal && this.playerPos.distanceTo(this.chestPos) < 7.5) {
      return { kind: 'chest', label: 'Equipment Chest', sublabel: 'Press [E] to Roll Gear' };
    }
    if (this.nextGateRig && this.playerPos.distanceTo(this.nextGatePos) < 9.5 && area.id < AREAS.length) {
      const nextA = getArea(area.id + 1);
      return {
        kind: 'next_gate',
        label: `Gate to ${nextA.name}`,
        sublabel: this.nextGateRig.unlocked
          ? 'Press [E] to Enter Next Area'
          : `Locked — Reach LV ${nextA.unlockLevel}`,
      };
    }
    if (this.prevGateRig && this.playerPos.distanceTo(this.prevGatePos) < 9.5 && area.id > 1) {
      const prevA = getArea(area.id - 1);
      return { kind: 'prev_gate', label: `Return to ${prevA.name}`, sublabel: 'Press [E] to Travel Back' };
    }
    return null;
  }

  public interactNearby(): void {
    const near = this.getNearbyInteractable();
    if (!near) {
      // If Mythic gear equipped, E triggers Mythic Slam
      this.castAbility('mythic_slam');
      return;
    }
    if (near.kind === 'next_gate') {
      const nextArea = getArea(this.state.currentArea + 1);
      if (this.state.level >= nextArea.unlockLevel || this.state.highestAreaUnlocked >= nextArea.id) {
        this.audio.playChime('click');
        this.loadArea(nextArea.id);
      } else {
        this.onToast?.(`Reach LV ${nextArea.unlockLevel} to unlock ${nextArea.name}!`, 'danger');
      }
    } else if (near.kind === 'prev_gate') {
      this.audio.playChime('click');
      this.loadArea(this.state.currentArea - 1);
    } else {
      this.onInteractRequest?.(near.kind);
    }
  }

  private tryAutoBuyTalents(): void {
    if (!this.state.talents.autoBuyTalents) return;
    const candidates: Array<{ key: 'atk' | 'coins' | 'xp' | 'attackSpeed'; cost: number }> = [];
    if (this.state.talents.atk < 75) {
      candidates.push({ key: 'atk', cost: getTalentCost('atk', this.state.talents.atk) });
    }
    if (this.state.talents.coins < 75) {
      candidates.push({ key: 'coins', cost: getTalentCost('coins', this.state.talents.coins) });
    }
    if (this.state.highestAreaUnlocked >= 3 && this.state.talents.xp < 25) {
      candidates.push({ key: 'xp', cost: getTalentCost('xp', this.state.talents.xp) });
    }
    if (this.state.talents.attackSpeed < 50) {
      candidates.push({ key: 'attackSpeed', cost: getTalentCost('attackSpeed', this.state.talents.attackSpeed) });
    }
    candidates.sort((a, b) => a.cost - b.cost);
    if (candidates.length > 0 && this.state.coins >= candidates[0].cost) {
      this.state.coins -= candidates[0].cost;
      this.state.talents[candidates[0].key] += 1;
      this.onStateChanged?.();
    }
  }

  private loop = (): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    this.animTime += dt;

    this.updateEnvironment(dt);

    if (this.isTitleScreen) {
      this.titleAngle += dt * 0.16;
      const r = 34;
      this.camera.position.set(Math.sin(this.titleAngle) * r, 14 + Math.sin(this.titleAngle * 2) * 2, Math.cos(this.titleAngle) * r);
      this.camera.lookAt(0, 3.5, -2);
      this.animateEntitiesIdle(dt);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.state.stats.playTimeSeconds += dt;
    this.updateTimers(dt);
    this.updatePlayer(dt);
    this.updatePets(dt);
    this.updateEntities(dt);
    this.updateHazards(dt);
    this.updateVfx(dt);
    this.updateCamera(dt);

    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= 10) {
      this.autoSaveTimer = 0;
      this.saveManager.save(this.state);
    }

    this.autoBuyTimer += dt;
    if (this.autoBuyTimer >= 0.75) {
      this.autoBuyTimer = 0;
      this.tryAutoBuyTalents();
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHudSnapshot();
    }

    this.renderer.render(this.scene, this.camera);
  };

  private updateEnvironment(dt: number): void {
    if (this.envRig) {
      this.envRig.causticTexture.offset.x += dt * 0.025;
      this.envRig.causticTexture.offset.y += dt * 0.018;
      for (const s of this.envRig.swayingProps) {
        s.obj.rotation.z = Math.sin(this.animTime * s.speed + s.phase) * 0.14;
      }
      const posAttr = this.envRig.bubbles.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) + dt * 1.15;
        if (y > 28) y = 1;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }
    if (this.podiumRig) {
      this.podiumRig.ring1.rotation.z += dt * 0.8;
      this.podiumRig.ring1.rotation.x += dt * 0.35;
      this.podiumRig.ring2.rotation.y -= dt * 1.1;
      this.podiumRig.crystal.rotation.y += dt * 0.9;
      this.podiumRig.crystal.position.y = 4.2 + Math.sin(this.animTime * 2.2) * 0.35;
    }
  }

  private animateEntitiesIdle(dt: number): void {
    for (const e of this.entities) {
      if (!e.alive) continue;
      this.animateRig(e.rig, this.animTime * 4 + e.patrolAngle, e.def.kind === 'food');
      if (e.def.kind !== 'food') {
        e.patrolAngle += dt * 0.45;
        e.pos.x = e.spawnPos.x + Math.cos(e.patrolAngle) * 3.5;
        e.pos.z = e.spawnPos.z + Math.sin(e.patrolAngle) * 3.5;
        e.rig.group.position.copy(e.pos);
        e.rig.group.rotation.y = -e.patrolAngle;
        e.hpSprite.position.set(e.pos.x, e.pos.y + e.def.scale * 1.45 + 1.1, e.pos.z);
      }
    }
  }

  private updateTimers(dt: number): void {
    if (this.playerAttackTimer > 0) this.playerAttackTimer = Math.max(0, this.playerAttackTimer - dt);
    if (this.playerAttackAnimTimer > 0) this.playerAttackAnimTimer = Math.max(0, this.playerAttackAnimTimer - dt);
    if (this.playerHitFlash > 0) this.playerHitFlash = Math.max(0, this.playerHitFlash - dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboTimer = 0;
        this.comboCount = 0;
      }
    }

    for (const key of Object.keys(this.abilityCooldowns)) {
      if (this.abilityCooldowns[key] > 0) {
        this.abilityCooldowns[key] = Math.max(0, this.abilityCooldowns[key] - dt);
      }
    }

    // Auto-Cast Abilities if enabled and an enemy is nearby
    const hasNearbyTarget = this.entities.some((e) => e.alive && e.pos.distanceTo(this.playerPos) < 18);
    if (hasNearbyTarget && !this.isPausedModal) {
      const ac = this.state.settings.autoCast;
      if (ac.ice_spike) this.castAbility('ice_spike');
      if (ac.fireball) this.castAbility('fireball');
      if (ac.charge) this.castAbility('charge');
      if (ac.boss_sword) this.castAbility('boss_sword');
      if (ac.mythic_slam) this.castAbility('mythic_slam');
    }
  }

  private pickAutoFarmTarget(): WorldEntity | null {
    const mode = this.state.settings.autoFarmTarget;
    const area = getArea(this.state.currentArea);
    const enemyDefs = area.entities.filter((d) => d.kind === 'enemy');
    const weakEnemyIds = new Set(enemyDefs.slice(0, Math.ceil(enemyDefs.length / 2)).map((d) => d.id));

    let best: WorldEntity | null = null;
    let bestDist = Infinity;

    for (const e of this.entities) {
      if (!e.alive) continue;
      if (mode === 'food' && e.def.kind !== 'food') continue;
      if (mode === 'boss' && e.def.kind !== 'boss') continue;
      if (mode === 'weak_enemies' && (e.def.kind !== 'enemy' || !weakEnemyIds.has(e.def.id))) continue;
      if (mode === 'strong_enemies' && (e.def.kind !== 'enemy' || weakEnemyIds.has(e.def.id))) continue;

      const d = e.pos.distanceTo(this.playerPos);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private updatePlayer(dt: number): void {
    const stats = this.getDerivedStats();
    const area = getArea(this.state.currentArea);
    const moveDir = new THREE.Vector3();

    if (!this.isPausedModal) {
      const forward = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));

      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveDir.add(forward);
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveDir.sub(forward);
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveDir.add(right);
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveDir.sub(right);
    }

    const manualMove = moveDir.lengthSq() > 0.001;
    if (manualMove) {
      this.clickedTargetUid = null;
    }

    // Auto-Farm logic
    if (!manualMove && this.state.settings.autoFarm && !this.isPausedModal) {
      if (this.state.settings.autoFarmArea !== this.state.currentArea && this.state.settings.autoFarmArea <= this.state.highestAreaUnlocked) {
        this.loadArea(this.state.settings.autoFarmArea);
        return;
      }
      const target = this.pickAutoFarmTarget();
      if (target) {
        const toT = target.pos.clone().sub(this.playerPos).setY(0);
        const dist = toT.length();
        const desiredDist = target.def.scale * 1.2 + 3.2;
        if (dist > desiredDist) {
          moveDir.copy(toT.normalize());
        } else {
          this.playerRotY = Math.atan2(toT.x, toT.z);
          if (this.playerAttackTimer <= 0) this.performPlayerAttack();
        }
      }
    } else if (!manualMove && this.clickedTargetUid) {
      const target = this.entities.find((e) => e.uid === this.clickedTargetUid && e.alive);
      if (target) {
        const toT = target.pos.clone().sub(this.playerPos).setY(0);
        const dist = toT.length();
        const desiredDist = target.def.scale * 1.2 + 3.5;
        if (dist > desiredDist) {
          moveDir.copy(toT.normalize());
        } else {
          this.playerRotY = Math.atan2(toT.x, toT.z);
          if (this.playerAttackTimer <= 0) this.performPlayerAttack();
        }
      } else {
        this.clickedTargetUid = null;
      }
    }

    // Charge dash override
    if (this.playerChargeTimer > 0) {
      this.playerChargeTimer -= dt;
      this.playerPos.addScaledVector(this.playerChargeDir, stats.moveSpeed * 2.8 * dt);
    } else if (moveDir.lengthSq() > 0.001) {
      moveDir.normalize();
      this.playerPos.addScaledVector(moveDir, stats.moveSpeed * dt);
      const targetYaw = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetYaw - this.playerRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerRotY += diff * Math.min(1, dt * 11);
    }

    // Clamp inside arena boundary
    const maxR = area.arenaRadius - 2.5;
    const horizDist = Math.hypot(this.playerPos.x, this.playerPos.z);
    if (horizDist > maxR) {
      this.playerPos.x = (this.playerPos.x / horizDist) * maxR;
      this.playerPos.z = (this.playerPos.z / horizDist) * maxR;
    }

    // Smooth vertical height following seafloor/platforms + gentle swim bob
    const groundY = this.getGroundHeight(this.playerPos.x, this.playerPos.z);
    const targetY = groundY + 2.8 + Math.sin(this.animTime * 2.5) * 0.25;
    this.playerPos.y += (targetY - this.playerPos.y) * Math.min(1, dt * 6);

    // Apply base transform & swim animation, then layer unique procedural physical attack animation
    const sp = getSpecies(this.state.level);
    this.playerRig.group.position.copy(this.playerPos);
    this.playerRig.group.rotation.set(0, this.playerRotY, 0);
    this.playerRig.group.scale.setScalar(sp.scale);
    this.animateRig(this.playerRig, this.animTime * (moveDir.lengthSq() > 0 ? 11 : 4.5), false);

    if (this.playerAttackAnimTimer > 0) {
      const p = 1 - this.playerAttackAnimTimer / Math.max(0.01, this.playerAttackAnimDuration);
      this.applyPhysicalAttackAnimation(this.playerRig, sp.archetype, p, this.playerAttackSide, sp.scale);
    } else {
      // Restore crab pincers / angler lure scale cleanly when idle
      if (sp.archetype === 'crab') {
        if (this.playerRig.leftFin) this.playerRig.leftFin.position.set(-1.1, 0.12, 0.95);
        if (this.playerRig.rightFin) this.playerRig.rightFin.position.set(1.1, 0.12, 0.95);
      } else if (sp.archetype === 'angler' && this.playerRig.extras[0]) {
        this.playerRig.extras[0].scale.setScalar(1);
      } else if (sp.archetype === 'eel' || sp.archetype === 'dragon' || sp.archetype === 'leviathan') {
        this.playerRig.extras.forEach((seg) => (seg.position.x = 0));
      }
    }

    // Hit flash tint
    for (const m of this.playerRig.bodyMaterials) {
      m.emissiveIntensity = this.playerHitFlash > 0 ? 1.0 : 0.1;
    }

    this.playerLight.position.set(this.playerPos.x, this.playerPos.y + 3, this.playerPos.z);

    // Auto-Attack or Spacebar held
    if (!this.isPausedModal && (this.keys.has('Space') || this.state.settings.autoAttack)) {
      if (this.playerAttackTimer <= 0) {
        const hasTarget = this.entities.some((e) => e.alive && e.pos.distanceTo(this.playerPos) < 16);
        if (this.keys.has('Space') || hasTarget) {
          this.performPlayerAttack();
        }
      }
    }

    // Walk-through unlocked area gate check
    if (this.nextGateRig && this.nextGateRig.unlocked && this.playerPos.distanceTo(this.nextGatePos) < 4.5) {
      this.audio.playChime('click');
      this.loadArea(this.state.currentArea + 1);
    }
  }

  private updatePets(dt: number): void {
    const count = this.petRigs.length;
    for (let i = 0; i < count; i++) {
      const p = this.petRigs[i];
      const angle = this.playerRotY + Math.PI + ((i - (count - 1) / 2) * 0.55);
      const dist = 3.2 + Math.floor(i / 4) * 2.0;
      const desired = new THREE.Vector3(
        this.playerPos.x + Math.sin(angle) * dist,
        this.playerPos.y + 0.5 + Math.sin(this.animTime * 3.2 + i) * 0.35,
        this.playerPos.z + Math.cos(angle) * dist
      );
      p.pos.lerp(desired, Math.min(1, dt * 6));
      p.rig.group.position.copy(p.pos);
      p.rig.group.rotation.y = this.playerRotY;
      this.animateRig(p.rig, this.animTime * 8 + i, false);
    }
  }

  private updateEntities(dt: number): void {
    const area = getArea(this.state.currentArea);

    for (const e of this.entities) {
      if (!e.alive) {
        e.respawnTimer -= dt;
        if (e.respawnTimer <= 0) {
          e.alive = true;
          e.hp = e.maxHp;
          e.pos.copy(e.spawnPos);
          e.rig.group.position.copy(e.pos);
          e.rig.group.visible = true;
          e.hpSprite.visible = true;
          updateEntityHealthBarSprite(e.hpSprite, e.def.name, e.hp, e.maxHp, e.def.kind === 'boss', e.def.kind === 'food');
        }
        continue;
      }

      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer -= dt;
        for (const m of e.rig.bodyMaterials) {
          m.emissiveIntensity = e.hitFlashTimer > 0 ? 1.1 : 0.1;
        }
      }

      if (e.chillTimer > 0) e.chillTimer = Math.max(0, e.chillTimer - dt);

      if (e.def.kind === 'food') {
        e.rig.group.position.y = e.spawnPos.y + Math.sin(this.animTime * 2 + e.patrolAngle) * 0.18;
        this.animateRig(e.rig, this.animTime * 2.5 + e.patrolAngle, true);
        continue;
      }

      // Hostile Enemy & Boss AI
      const distToPlayer = e.pos.distanceTo(this.playerPos);
      const aggro = e.def.aggroRange ?? 16;
      const moveSpeed = (e.def.speed ?? 6.5) * (e.chillTimer > 0 ? 0.5 : 1);

      if (distToPlayer < aggro && !this.isPausedModal) {
        const toPlayer = this.playerPos.clone().sub(e.pos).setY(0);
        const stopDist = e.def.scale * 1.1 + 1.9;
        if (toPlayer.length() > stopDist) {
          toPlayer.normalize();
          e.pos.addScaledVector(toPlayer, moveSpeed * dt);
          e.rotY = Math.atan2(toPlayer.x, toPlayer.z);
        }
        if (distToPlayer <= stopDist + 1.5) {
          e.attackCooldown -= dt;
          if (e.attackCooldown <= 0) {
            e.attackCooldown = e.def.kind === 'boss' ? 1.25 : 1.1;
            const { enemyDmgMult } = this.getAreaDifficultyTuning();
            this.damagePlayer(e.def.baseDamage * enemyDmgMult);
          }
        }
      } else {
        // Gentle patrol around spawn point
        e.patrolTimer -= dt;
        if (e.patrolTimer <= 0) {
          e.patrolTimer = 2 + Math.random() * 3;
          e.patrolAngle = Math.random() * Math.PI * 2;
        }
        const patrolTarget = new THREE.Vector3(
          e.spawnPos.x + Math.cos(e.patrolAngle) * 5.5,
          e.spawnPos.y,
          e.spawnPos.z + Math.sin(e.patrolAngle) * 5.5
        );
        const toPatrol = patrolTarget.sub(e.pos).setY(0);
        if (toPatrol.length() > 0.6) {
          toPatrol.normalize();
          e.pos.addScaledVector(toPatrol, moveSpeed * 0.42 * dt);
          e.rotY = Math.atan2(toPatrol.x, toPatrol.z);
        }
      }

      // Arena clamp
      const r = area.arenaRadius - 3;
      const hd = Math.hypot(e.pos.x, e.pos.z);
      if (hd > r) {
        e.pos.x = (e.pos.x / hd) * r;
        e.pos.z = (e.pos.z / hd) * r;
      }

      e.pos.y = this.getGroundHeight(e.pos.x, e.pos.z) + (e.def.kind === 'boss' ? 3.8 : 2.5) + Math.sin(this.animTime * 2.5 + e.patrolAngle) * 0.25;
      e.rig.group.position.copy(e.pos);
      e.rig.group.rotation.y = e.rotY;
      e.hpSprite.position.set(e.pos.x, e.pos.y + e.def.scale * 1.45 + 1.1, e.pos.z);
      this.animateRig(e.rig, this.animTime * 7 + e.patrolAngle, false);
    }
  }

  private updateHazards(dt: number): void {
    const area = getArea(this.state.currentArea);
    if (!area.hasHazards) return;

    this.hazardSpawnTimer -= dt;
    if (this.hazardSpawnTimer <= 0 && this.hazards.length < 3) {
      this.hazardSpawnTimer = 5.5;
      const hx = this.playerPos.x + (Math.random() - 0.5) * 18;
      const hz = this.playerPos.z + (Math.random() - 0.5) * 18;
      const radius = 5.2;
      const ringMat = new THREE.MeshBasicMaterial({
        color: area.hazardColor ?? 0xf97316,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.4, radius, 28), ringMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(hx, this.getGroundHeight(hx, hz) + 0.35, hz);
      this.scene.add(mesh);

      this.hazards.push({
        mesh,
        ringMat,
        x: hx,
        z: hz,
        radius,
        timer: 0,
        warnDuration: 1.8,
        activeDuration: 0.7,
        didDamage: false,
      });
    }

    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.timer += dt;
      if (h.timer < h.warnDuration) {
        h.ringMat.opacity = 0.22 + Math.sin(h.timer * 14) * 0.14;
      } else if (h.timer < h.warnDuration + h.activeDuration) {
        h.ringMat.opacity = 0.85;
        if (!h.didDamage && Math.hypot(this.playerPos.x - h.x, this.playerPos.z - h.z) <= h.radius) {
          h.didDamage = true;
          const stats = this.getDerivedStats();
          this.damagePlayer(stats.maxHp * 0.18);
        }
      } else {
        this.scene.remove(h.mesh);
        this.hazards.splice(i, 1);
      }
    }
  }

  private applyPhysicalAttackAnimation(
    rig: AnimatedCreatureRig,
    archetype: CreatureArchetype,
    p: number, // 0..1 progress
    side: number, // +1 or -1
    baseScale: number
  ): void {
    const fwdX = Math.sin(this.playerRotY);
    const fwdZ = Math.cos(this.playerRotY);
    const applyForward = (dist: number) => {
      rig.group.position.x += fwdX * dist;
      rig.group.position.z += fwdZ * dist;
    };

    if (archetype === 'turtle') {
      // Tucked-in 360° spinning shell ram
      const ram = Math.sin(p * Math.PI) * 1.65;
      applyForward(ram);
      rig.group.rotation.y += p * Math.PI * 2 * side;
      rig.group.rotation.z = Math.sin(p * Math.PI) * 0.25 * side;
      if (rig.leftFin) rig.leftFin.rotation.y = -0.85 * Math.sin(p * Math.PI);
      if (rig.rightFin) rig.rightFin.rotation.y = 0.85 * Math.sin(p * Math.PI);
    } else if (archetype === 'puffer' || archetype === 'sunfish' || archetype === 'batfish') {
      // Rapid puff-up / swell followed by explosive radial body slam
      if (p < 0.45) {
        const swell = Math.sin((p / 0.45) * (Math.PI / 2));
        rig.group.scale.set(
          baseScale * (1 + swell * 0.42),
          baseScale * (1 + swell * 0.34),
          baseScale * (1 + swell * 0.42)
        );
        rig.group.position.y += swell * 0.55;
      } else {
        const slamP = (p - 0.45) / 0.55;
        const release = 1 - slamP;
        rig.group.scale.set(
          baseScale * (1 + release * 0.42 - Math.sin(slamP * Math.PI) * 0.14),
          baseScale * (1 + release * 0.34 - Math.sin(slamP * Math.PI) * 0.18),
          baseScale * (1 + release * 0.42 - Math.sin(slamP * Math.PI) * 0.14)
        );
        rig.group.position.y -= Math.sin(slamP * Math.PI) * 0.65;
        rig.group.rotation.x = Math.sin(slamP * Math.PI) * 0.32;
      }
    } else if (archetype === 'swordfish') {
      // Coiled pullback followed by needle-sharp darting thrust
      const thrust = p < 0.24 ? -(p / 0.24) * 0.85 : Math.sin(((p - 0.24) / 0.76) * Math.PI) * 2.45;
      applyForward(thrust);
      rig.group.rotation.x = p < 0.24 ? -0.14 : Math.sin(((p - 0.24) / 0.76) * Math.PI) * 0.18;
      if (rig.tail) rig.tail.rotation.y = Math.sin(p * Math.PI * 3) * 0.75;
    } else if (archetype === 'eel' || archetype === 'dragon' || archetype === 'leviathan') {
      // Coiled S-curve windup into explosive forward strike
      const strike = p < 0.3 ? -(p / 0.3) * 0.75 : Math.sin(((p - 0.3) / 0.7) * Math.PI) * 2.15;
      applyForward(strike);
      rig.group.rotation.y += Math.sin(p * Math.PI * 2) * 0.32 * side;
      rig.extras.forEach((seg, idx) => {
        seg.position.x = Math.sin(p * Math.PI * 2.5 + idx * 1.1) * 0.58 * side;
      });
    } else if (archetype === 'shark' || archetype === 'crocodile' || archetype === 'dolphin' || archetype === 'whale') {
      // Heavy predatory jaw-chomp lunge with head thrash
      const lunge = Math.sin(p * Math.PI) * 1.95;
      applyForward(lunge);
      const pitch = p < 0.32 ? -(p / 0.32) * 0.32 : Math.sin(((p - 0.32) / 0.68) * Math.PI) * 0.28;
      rig.group.rotation.x = pitch;
      rig.group.rotation.z = Math.sin(p * Math.PI * 3) * 0.34 * side;
      rig.group.rotation.y += Math.sin(p * Math.PI * 2) * 0.22 * side;
      if (rig.tail) rig.tail.rotation.y = Math.sin(p * Math.PI * 3) * 0.75;
    } else if (archetype === 'lionfish') {
      // Spine-flare spin lunge
      applyForward(Math.sin(p * Math.PI) * 1.55);
      rig.group.rotation.x = -Math.sin(p * Math.PI) * 0.38;
      rig.group.rotation.z = Math.sin(p * Math.PI * 2) * 0.35 * side;
      if (rig.leftFin) rig.leftFin.rotation.y = Math.sin(p * Math.PI) * 0.8;
      if (rig.rightFin) rig.rightFin.rotation.y = -Math.sin(p * Math.PI) * 0.8;
    } else if (archetype === 'crab') {
      // Alternating pincer punch & torso twist
      const snap = Math.sin(p * Math.PI);
      applyForward(snap * 1.05);
      rig.group.rotation.y += snap * 0.38 * side;
      if (side > 0 && rig.leftFin) {
        rig.leftFin.position.set(-1.1 + snap * 0.35, 0.12 + snap * 0.2, 0.95 + snap * 0.95);
      } else if (rig.rightFin) {
        rig.rightFin.position.set(1.1 - snap * 0.35, 0.12 + snap * 0.2, 0.95 + snap * 0.95);
      }
    } else if (archetype === 'octopus') {
      // Dynamic 360° tentacle sweep spin
      const sweep = Math.sin(p * Math.PI);
      applyForward(sweep * 1.25);
      rig.group.position.y += sweep * 0.45;
      rig.group.rotation.y += p * Math.PI * 2 * side;
      rig.extras.forEach((t, idx) => {
        const a = (idx / Math.max(1, rig.extras.length)) * Math.PI * 2;
        t.rotation.x = Math.PI + 0.35 + sweep * 0.65;
        t.rotation.z = Math.cos(a) * (0.35 + sweep * 0.55);
      });
    } else if (archetype === 'angler') {
      // Glowing lure flash + ambush chomp lunge
      const chomp = Math.sin(p * Math.PI);
      applyForward(chomp * 1.75);
      rig.group.rotation.x = p < 0.35 ? -0.35 * (p / 0.35) : 0.32 * Math.sin(((p - 0.35) / 0.65) * Math.PI);
      if (rig.extras[0]) {
        rig.extras[0].scale.setScalar(1 + chomp * 1.35);
      }
    } else if (archetype === 'cosmic') {
      // Levitating charge + beam/slam recoil kick
      if (p < 0.32) {
        const charge = p / 0.32;
        rig.group.position.y += charge * 0.7;
        rig.group.rotation.x = -charge * 0.2;
      } else {
        const recP = (p - 0.32) / 0.68;
        const kick = Math.sin(recP * Math.PI);
        applyForward(-kick * 1.15);
        rig.group.position.y += (1 - recP) * 0.7;
        rig.group.rotation.x = -kick * 0.34;
      }
      if (rig.extras[0]) {
        rig.extras[0].rotation.z += 0.35;
      }
    } else {
      // Standard fish (Little Yellow, Green Fish, Pink Fish, Clownfish, Catfish, Square Fish, Tuna):
      // Quick forward dash-lunge with sharp body whip/snap & brief recoil
      let offset = 0;
      if (p < 0.18) {
        offset = -(p / 0.18) * 0.45;
      } else if (p < 0.62) {
        offset = Math.sin(((p - 0.18) / 0.44) * Math.PI) * 1.7;
      } else {
        offset = -Math.sin(((p - 0.62) / 0.38) * Math.PI) * 0.35;
      }
      applyForward(offset);
      rig.group.rotation.y += Math.sin(p * Math.PI * 2) * 0.42 * side;
      rig.group.rotation.z = Math.sin(p * Math.PI * 2) * 0.24 * side;
      if (rig.tail) rig.tail.rotation.y = Math.sin(p * Math.PI * 3) * 0.85;
    }
  }

  private animateRig(rig: AnimatedCreatureRig, t: number, isFood: boolean): void {
    if (rig.tail) rig.tail.rotation.y = Math.sin(t) * 0.42;
    if (rig.leftFin) rig.leftFin.rotation.y = Math.sin(t * 0.9) * 0.28;
    if (rig.rightFin) rig.rightFin.rotation.y = -Math.sin(t * 0.9) * 0.28;
    if (isFood) {
      rig.extras.forEach((ex, i) => {
        ex.rotation.z = Math.sin(t * 0.6 + i) * 0.15;
      });
    } else {
      rig.extras.forEach((ex, i) => {
        ex.rotation.y += 0.01 * (i % 2 === 0 ? 1 : -1);
      });
    }
  }

  private updateCamera(dt: number): void {
    const offsetX = Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    const offsetY = Math.sin(this.camPitch) * this.camDist + 2.5;
    const offsetZ = Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;

    const desired = new THREE.Vector3(
      this.playerPos.x + offsetX,
      Math.max(2.5, this.playerPos.y + offsetY),
      this.playerPos.z + offsetZ
    );
    this.camera.position.lerp(desired, Math.min(1, dt * 8));
    this.camera.lookAt(this.playerPos.x, this.playerPos.y + 1.2, this.playerPos.z);
  }

  private updateVfx(dt: number): void {
    for (let i = this.vfxList.length - 1; i >= 0; i--) {
      const v = this.vfxList[i];
      v.life += dt;
      const p = Math.min(1, v.life / v.maxLife);
      v.update(dt, p);
      if (v.life >= v.maxLife) {
        this.scene.remove(v.mesh);
        this.vfxList.splice(i, 1);
      }
    }
  }

  private spawnShockwave(center: THREE.Vector3, maxRadius: number, color: number): void {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.5, 1.3, 32), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(center.x, center.y, center.z);
    this.scene.add(mesh);
    this.vfxList.push({
      mesh,
      life: 0,
      maxLife: 0.42,
      update: (_dt, p) => {
        const s = 1 + p * (maxRadius / 1.3);
        mesh.scale.set(s, s, 1);
        mat.opacity = 0.78 * (1 - p);
      },
    });
  }

  private spawnBeamVfx(origin: THREE.Vector3, dir: THREE.Vector3, length: number, color: number, dur: number): void {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, length, 10), mat);
    mesh.position.copy(origin).addScaledVector(dir, length * 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    this.scene.add(mesh);
    this.vfxList.push({
      mesh,
      life: 0,
      maxLife: dur,
      update: (_dt, p) => {
        mat.opacity = 0.85 * (1 - p);
        mesh.scale.set(1 - p * 0.5, 1, 1 - p * 0.5);
      },
    });
  }

  private spawnBiteVfx(pos: THREE.Vector3, color: number): void {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.35, 24, 1, 0, Math.PI * 1.4), mat);
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
    group.add(core);
    group.position.copy(pos);
    this.scene.add(group);
    this.vfxList.push({
      mesh: group,
      life: 0,
      maxLife: 0.22,
      update: (_dt, p) => {
        group.scale.setScalar(0.85 + p * 1.25);
        group.rotation.y += 0.25;
        mat.opacity = 0.72 * (1 - p);
      },
    });
  }

  private spawnSwordSlashVfx(pos: THREE.Vector3): void {
    const mat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 9, 1.2), mat);
    mesh.position.set(pos.x, pos.y + 4.5, pos.z);
    mesh.rotation.z = 0.4;
    this.scene.add(mesh);
    this.vfxList.push({
      mesh,
      life: 0,
      maxLife: 0.45,
      update: (_dt, p) => {
        mesh.position.y = pos.y + 4.5 - p * 3.5;
        mesh.rotation.z = 0.4 - p * 1.4;
        mat.opacity = 0.9 * (1 - p);
      },
    });
  }

  private spawnBurstParticles(pos: THREE.Vector3, color: number, count: number): void {
    const group = new THREE.Group();
    const dirs: THREE.Vector3[] = [];
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const geo = new THREE.SphereGeometry(0.28, 6, 6);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      group.add(m);
      dirs.push(new THREE.Vector3((Math.random() - 0.5) * 14, Math.random() * 9 + 2, (Math.random() - 0.5) * 14));
    }
    group.position.copy(pos);
    this.scene.add(group);
    this.vfxList.push({
      mesh: group,
      life: 0,
      maxLife: 0.55,
      update: (dt, p) => {
        group.children.forEach((c, i) => {
          c.position.addScaledVector(dirs[i], dt);
          c.scale.setScalar(1 - p);
        });
        mat.opacity = 0.9 * (1 - p);
      },
    });
  }

  private spawnFloatingText(worldPos: THREE.Vector3, text: string, color: string, big = false): void {
    const projected = worldPos.clone().project(this.camera);
    if (projected.z > 1) return;
    const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;
    const el = document.createElement('div');
    el.className = big ? 'float-text big' : 'float-text';
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    this.floatingContainer.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  private emitHudSnapshot(): void {
    if (!this.onHudUpdate) return;
    const stats = this.getDerivedStats();
    const area = getArea(this.state.currentArea);

    let activeBoss: { name: string; hp: number; maxHp: number } | null = null;
    for (const e of this.entities) {
      if (e.def.kind === 'boss' && e.alive && e.pos.distanceTo(this.playerPos) < 36) {
        activeBoss = { name: e.def.name, hp: e.hp, maxHp: e.maxHp };
        break;
      }
    }

    const minimapEntities = this.entities
      .filter((e) => e.alive)
      .map((e) => ({ x: e.pos.x, z: e.pos.z, kind: e.def.kind }));

    this.onHudUpdate({
      hp: this.playerHp,
      maxHp: stats.maxHp,
      stats,
      comboCount: this.comboCount,
      comboTimer: this.comboTimer,
      activeBoss,
      abilityCooldowns: { ...this.abilityCooldowns },
      nearby: this.getNearbyInteractable(),
      area,
      playerPos: { x: this.playerPos.x, z: this.playerPos.z },
      minimapEntities,
    });
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      this.keys.add(e.code);
      if (this.isTitleScreen || this.isPausedModal) return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.triggerManualAttack();
      } else if (e.code === 'Digit1') {
        this.castAbility('ice_spike');
      } else if (e.code === 'Digit2') {
        this.castAbility('fireball');
      } else if (e.code === 'Digit3') {
        this.castAbility('charge');
      } else if (e.code === 'Digit4') {
        this.castAbility('boss_sword');
      } else if (e.code === 'KeyE') {
        this.interactNearby();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this.audio.init();
      if (this.isTitleScreen || this.isPausedModal) return;
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging || this.isTitleScreen || this.isPausedModal) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.0065;
      this.camPitch = Math.max(0.14, Math.min(1.18, this.camPitch + dy * 0.005));
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (this.isTitleScreen || this.isPausedModal) return;

      // Short click -> raycast target or attack
      this.pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);

      // Check clicking Rebirth Podium
      if (this.podiumRig) {
        const podHit = this.raycaster.intersectObject(this.podiumRig.group, true);
        if (podHit.length > 0 && podHit[0].distance < 48) {
          this.onInteractRequest?.('rebirth');
          return;
        }
      }

      // Check clicking an entity
      const meshes: THREE.Object3D[] = [];
      for (const ent of this.entities) {
        if (ent.alive) meshes.push(ent.rig.group);
      }
      const hits = this.raycaster.intersectObjects(meshes, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && obj.parent && obj.parent !== this.scene) obj = obj.parent;
        const found = this.entities.find((ent) => ent.rig.group === obj);
        if (found) {
          this.clickedTargetUid = found.uid;
          if (found.pos.distanceTo(this.playerPos) < 15) {
            this.triggerManualAttack();
          }
          return;
        }
      }

      this.triggerManualAttack();
    });

    dom.addEventListener(
      'wheel',
      (e) => {
        if (this.isTitleScreen || this.isPausedModal) return;
        this.camDist = Math.max(10, Math.min(36, this.camDist + e.deltaY * 0.015));
      },
      { passive: true }
    );
  }
}
