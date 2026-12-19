import { AREAS, getArea } from '../data/areas';
import {
  ACHIEVEMENTS,
  ACTIVE_ABILITIES,
  BOOSTS,
  CHESTS,
  DAILY_LOGIN_REWARDS,
  EGGS,
  ELEMENT_COLORS,
  GEAR_SLOT_COSTS,
  PET_SLOT_COSTS,
  REBIRTH_TIERS,
} from '../data/progression';
import { getSpecies, MAX_SPECIES_LEVEL, SPECIES_LIST } from '../data/species';
import { GameEngine, HudSnapshot } from '../engine/GameEngine';
import {
  getGearEffectiveStats,
  getPetEffectiveMult,
  getTalentCost,
  hatchEggRoll,
  mergeAllPets,
  rollChestGear,
} from '../systems/StatsCalculator';
import { AutoFarmTarget, GearInstance, PetInstance, Rarity } from '../types';
import { formatDuration, formatNumber, formatPercent, RARITY_COLORS, RARITY_ORDER, todayKey, toRoman } from '../utils/format';

type ModalId = null | 'map' | 'rebirth' | 'pets' | 'gear' | 'talents' | 'codex' | 'settings' | 'delete_confirm' | 'offline';

export class UIManager {
  private root: HTMLElement;
  private engine: GameEngine;
  private onTitleScreen = true;
  private activeModal: ModalId = null;
  private modalSubTab = 'main';
  private petRarityFilter: Rarity | 'All' = 'All';
  private lastHatchResults: PetInstance[] = [];
  private lastChestResults: GearInstance[] = [];
  private lastHud: HudSnapshot | null = null;
  private offlineReward: { seconds: number; coins: number; xp: number } | null = null;
  private deleteReturnToTitle = false;

  private toastContainer: HTMLElement;

  // Live HUD element refs (updated at 12Hz without rebuilding DOM)
  private hudRefs: {
    areaName?: HTMLElement;
    coins?: HTMLElement;
    rebirths?: HTMLElement;
    comboWrap?: HTMLElement;
    bossWrap?: HTMLElement;
    bossName?: HTMLElement;
    bossHpText?: HTMLElement;
    bossFill?: HTMLElement;
    speciesName?: HTMLElement;
    attackStyle?: HTMLElement;
    hpText?: HTMLElement;
    hpFill?: HTMLElement;
    xpText?: HTMLElement;
    xpFill?: HTMLElement;
    interactBanner?: HTMLElement;
    minimapCanvas?: HTMLCanvasElement;
    abilityBtns?: Map<string, HTMLElement>;
  } = {};

  constructor(root: HTMLElement, engine: GameEngine, offlineSeconds: number) {
    this.root = root;
    this.engine = engine;

    this.toastContainer = document.createElement('div');
    this.toastContainer.className = 'toast-container';
    document.body.appendChild(this.toastContainer);

    // Calculate offline earnings if returning after >= 60s
    if (offlineSeconds >= 60 && this.engine.saveManager.hasExistingSave()) {
      const capped = Math.min(offlineSeconds, 3600 * 12);
      const area = getArea(this.engine.state.currentArea);
      const refFood = area.entities[0];
      const stats = this.engine.getDerivedStats();
      const cycles = capped / 6;
      const coins = Math.round(refFood.coinReward * stats.coinMult * cycles * 0.35);
      const xp = Math.round(refFood.xpReward * stats.xpMult * cycles * 0.35);
      if (coins > 0 || xp > 0) {
        this.offlineReward = { seconds: capped, coins, xp };
      }
    }

    this.engine.onHudUpdate = (snap) => {
      this.lastHud = snap;
      this.updateLiveHud(snap);
    };
    this.engine.onStateChanged = () => {
      if (this.activeModal && this.activeModal !== 'delete_confirm' && this.activeModal !== 'offline') {
        this.renderModalOnly();
      }
    };
    this.engine.onInteractRequest = (kind) => {
      if (kind === 'rebirth') this.openModal('rebirth');
      else if (kind === 'egg') this.openModal('pets', 'eggs');
      else if (kind === 'chest') this.openModal('gear', 'chests');
    };
    this.engine.onToast = (msg, tone) => this.showToast(msg, tone);

    this.render();
  }

  public showToast(msg: string, tone: 'info' | 'gold' | 'danger' | 'epic' = 'info'): void {
    const el = document.createElement('div');
    el.className = `toast ${tone}`;
    el.textContent = msg;
    this.toastContainer.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  private enterGame(): void {
    this.engine.audio.init();
    this.engine.audio.playChime('click');
    this.onTitleScreen = false;
    this.engine.setTitleScreenMode(false);
    this.render();
    if (this.offlineReward) {
      this.openModal('offline');
    }
  }

  private openModal(id: ModalId, subTab = 'main'): void {
    this.engine.audio.playChime('click');
    this.activeModal = id;
    this.modalSubTab = subTab;
    this.engine.setModalOpen(id !== null);
    this.renderModalOnly();
  }

  private closeModal(): void {
    this.activeModal = null;
    this.engine.setModalOpen(false);
    const existing = this.root.querySelector('.modal-backdrop');
    if (existing) existing.remove();
  }

  private render(): void {
    this.root.innerHTML = '';
    if (this.onTitleScreen) {
      this.renderTitleScreen();
    } else {
      this.renderHudShell();
    }
    if (this.activeModal) {
      this.renderModalOnly();
    }
  }

  private renderTitleScreen(): void {
    const hasSave = this.engine.saveManager.hasExistingSave();
    const st = this.engine.state;
    const sp = getSpecies(st.level);
    const area = getArea(st.currentArea);

    const wrap = document.createElement('div');
    wrap.className = 'title-screen';
    wrap.innerHTML = `
      <div class="title-card">
        <div class="title-badge">3D Underwater Action-Idle RPG</div>
        <h1 class="title-logo">FISH EVOLUTION 2</h1>
        <p class="title-sub">Swim through 21 deep-sea realms, evolve across 168 species, hatch mythic pets, and ascend the Rebirth Podium.</p>
        ${
          hasSave
            ? `
          <div class="save-summary-box">
            <div><div class="save-stat-label">Species</div><div class="save-stat-val">LV ${st.level} ${sp.name}</div></div>
            <div><div class="save-stat-label">Area</div><div class="save-stat-val">${area.name}</div></div>
            <div><div class="save-stat-label">Coins</div><div class="save-stat-val" style="color:#fbbf24">${formatNumber(st.coins)}</div></div>
            <div><div class="save-stat-label">Rebirths</div><div class="save-stat-val" style="color:#38bdf8">${st.rebirths} / 10</div></div>
          </div>
        `
            : ''
        }
        <div class="title-actions">
          <button class="btn btn-hero" id="btn-play-game">${hasSave ? '▶ CONTINUE JOURNEY' : '▶ DIVE IN — PLAY GAME'}</button>
          <div class="title-row-actions">
            <button class="btn btn-ghost" id="btn-title-mute">${st.settings.muted ? '🔇 Audio Muted' : '🔊 Audio On'}</button>
            ${
              hasSave
                ? `<button class="btn btn-danger" id="btn-title-delete">🗑️ Delete Save Data</button>`
                : ''
            }
          </div>
        </div>
        <div class="controls-strip">
          <span><kbd>W A S D</kbd> Swim</span>
          <span><kbd>Mouse Drag</kbd> Orbit Camera</span>
          <span><kbd>Click</kbd> / <kbd>Space</kbd> Attack</span>
          <span><kbd>1–4</kbd> Abilities</span>
          <span><kbd>E</kbd> Interact / Mythic Slam</span>
        </div>
      </div>
    `;

    this.root.appendChild(wrap);

    wrap.querySelector('#btn-play-game')?.addEventListener('click', () => this.enterGame());
    wrap.querySelector('#btn-title-mute')?.addEventListener('click', () => {
      this.engine.audio.init();
      st.settings.muted = !st.settings.muted;
      this.engine.audio.setVolumes(st.settings.musicVolume, st.settings.sfxVolume, st.settings.muted);
      this.engine.saveManager.save(st);
      this.render();
    });
    wrap.querySelector('#btn-title-delete')?.addEventListener('click', () => {
      this.deleteReturnToTitle = true;
      this.openModal('delete_confirm');
    });
  }

  private renderHudShell(): void {
    const st = this.engine.state;
    const hud = document.createElement('div');
    hud.innerHTML = `
      <div class="hud-top">
        <div class="hud-pill-group">
          <div class="hud-pill clickable" id="hud-area-pill">🗺️ <span id="hud-area-name">Area 1: Shallow Waters</span></div>
          <div class="hud-pill gold">🪙 <span id="hud-coins">${formatNumber(st.coins)}</span></div>
          <div class="hud-pill">✨ Rebirths: <span id="hud-rebirths">${st.rebirths}/10</span></div>
          <div class="hud-pill combo" id="hud-combo-wrap" style="display:none"></div>
        </div>
        <div class="minimap-card" title="Radar">
          <canvas class="minimap-canvas" id="minimap-canvas" width="128" height="128"></canvas>
        </div>
      </div>

      <div class="boss-bar-wrap" id="boss-bar-wrap" style="display:none">
        <div class="boss-bar-header">
          <span id="boss-name">👑 AREA BOSS</span>
          <span id="boss-hp-text">0 / 0</span>
        </div>
        <div class="bar-track"><div class="bar-fill boss" id="boss-hp-fill" style="width:100%"></div></div>
      </div>

      <div class="hud-dock">
        <button class="dock-btn" data-modal="map"><span class="icon">🗺️</span><span class="lbl">Areas</span></button>
        <button class="dock-btn" data-modal="rebirth"><span class="icon">✨</span><span class="lbl">Rebirth</span></button>
        <button class="dock-btn" data-modal="pets"><span class="icon">🥚</span><span class="lbl">Pets</span></button>
        <button class="dock-btn" data-modal="gear"><span class="icon">🛡️</span><span class="lbl">Gear</span></button>
        <button class="dock-btn" data-modal="talents"><span class="icon">⚡</span><span class="lbl">Talents</span></button>
        <button class="dock-btn" data-modal="codex"><span class="icon">📖</span><span class="lbl">Codex</span></button>
        <button class="dock-btn" data-modal="settings"><span class="icon">⚙️</span><span class="lbl">Menu</span></button>
      </div>

      <div class="interact-banner" id="interact-banner" style="display:none"></div>

      <div class="hud-bottom">
        <div class="hud-bottom-top">
          <div class="species-title">
            <span id="hud-species-name">LV 0 Little Yellow</span>
            <span class="style-tag" id="hud-attack-style">BITE</span>
          </div>
          <div class="auto-controls">
            <button class="toggle-chip ${st.settings.autoAttack ? 'active' : ''}" id="btn-auto-atk">⚔️ Auto-Attack</button>
            <button class="toggle-chip ${st.settings.autoFarm ? 'active' : ''}" id="btn-auto-farm">🤖 Auto-Farm</button>
            <select class="input-field" id="sel-farm-target" style="padding:5px 8px;font-size:11px">
              <option value="everything" ${st.settings.autoFarmTarget === 'everything' ? 'selected' : ''}>All Targets</option>
              <option value="food" ${st.settings.autoFarmTarget === 'food' ? 'selected' : ''}>Food Only</option>
              <option value="weak_enemies" ${st.settings.autoFarmTarget === 'weak_enemies' ? 'selected' : ''}>Weak Enemies</option>
              <option value="strong_enemies" ${st.settings.autoFarmTarget === 'strong_enemies' ? 'selected' : ''}>Strong Enemies</option>
              <option value="boss" ${st.settings.autoFarmTarget === 'boss' ? 'selected' : ''}>Area Boss</option>
            </select>
          </div>
        </div>

        <div class="bars-grid">
          <div>
            <div class="bar-label-row"><span>HP</span><span id="hud-hp-text">10 / 10</span></div>
            <div class="bar-track"><div class="bar-fill hp" id="hud-hp-fill" style="width:100%"></div></div>
          </div>
          <div>
            <div class="bar-label-row"><span>EVOLUTION XP</span><span id="hud-xp-text">0 / 100</span></div>
            <div class="bar-track"><div class="bar-fill xp" id="hud-xp-fill" style="width:0%"></div></div>
          </div>
        </div>

        <div class="action-row">
          <div class="abilities-row" id="abilities-row">
            ${ACTIVE_ABILITIES.map(
              (a) => `<button class="ability-btn" data-ab="${a.id}"><span class="key-badge">${a.key}</span>${a.name}</button>`
            ).join('')}
            <button class="ability-btn" data-ab="mythic_slam"><span class="key-badge" style="background:#f43f5e">E</span>Mythic Slam</button>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-manual-atk">🦈 ATTACK [Space]</button>
        </div>
      </div>
    `;

    this.root.appendChild(hud);

    this.hudRefs = {
      areaName: hud.querySelector('#hud-area-name') as HTMLElement,
      coins: hud.querySelector('#hud-coins') as HTMLElement,
      rebirths: hud.querySelector('#hud-rebirths') as HTMLElement,
      comboWrap: hud.querySelector('#hud-combo-wrap') as HTMLElement,
      bossWrap: hud.querySelector('#boss-bar-wrap') as HTMLElement,
      bossName: hud.querySelector('#boss-name') as HTMLElement,
      bossHpText: hud.querySelector('#boss-hp-text') as HTMLElement,
      bossFill: hud.querySelector('#boss-hp-fill') as HTMLElement,
      speciesName: hud.querySelector('#hud-species-name') as HTMLElement,
      attackStyle: hud.querySelector('#hud-attack-style') as HTMLElement,
      hpText: hud.querySelector('#hud-hp-text') as HTMLElement,
      hpFill: hud.querySelector('#hud-hp-fill') as HTMLElement,
      xpText: hud.querySelector('#hud-xp-text') as HTMLElement,
      xpFill: hud.querySelector('#hud-xp-fill') as HTMLElement,
      interactBanner: hud.querySelector('#interact-banner') as HTMLElement,
      minimapCanvas: hud.querySelector('#minimap-canvas') as HTMLCanvasElement,
      abilityBtns: new Map(),
    };

    hud.querySelectorAll('.ability-btn').forEach((btn) => {
      const id = btn.getAttribute('data-ab')!;
      this.hudRefs.abilityBtns?.set(id, btn as HTMLElement);
      btn.addEventListener('click', () => {
        this.engine.castAbility(id as 'ice_spike' | 'fireball' | 'charge' | 'boss_sword' | 'mythic_slam');
      });
    });

    hud.querySelector('#hud-area-pill')?.addEventListener('click', () => this.openModal('map'));
    hud.querySelectorAll('.dock-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = btn.getAttribute('data-modal') as ModalId;
        this.openModal(m);
      });
    });
    hud.querySelector('#interact-banner')?.addEventListener('click', () => this.engine.interactNearby());
    hud.querySelector('#btn-manual-atk')?.addEventListener('click', () => this.engine.triggerManualAttack());

    const autoAtkBtn = hud.querySelector('#btn-auto-atk')!;
    autoAtkBtn.addEventListener('click', () => {
      st.settings.autoAttack = !st.settings.autoAttack;
      autoAtkBtn.classList.toggle('active', st.settings.autoAttack);
      this.engine.saveManager.save(st);
    });

    const autoFarmBtn = hud.querySelector('#btn-auto-farm')!;
    autoFarmBtn.addEventListener('click', () => {
      st.settings.autoFarm = !st.settings.autoFarm;
      st.settings.autoFarmArea = st.currentArea;
      autoFarmBtn.classList.toggle('active', st.settings.autoFarm);
      this.engine.saveManager.save(st);
    });

    const farmSel = hud.querySelector('#sel-farm-target') as HTMLSelectElement;
    farmSel.addEventListener('change', () => {
      st.settings.autoFarmTarget = farmSel.value as AutoFarmTarget;
      this.engine.saveManager.save(st);
    });

    if (this.lastHud) this.updateLiveHud(this.lastHud);
  }

  private updateLiveHud(snap: HudSnapshot): void {
    if (this.onTitleScreen || !this.hudRefs.coins) return;
    const st = this.engine.state;
    const sp = getSpecies(st.level);

    this.hudRefs.areaName!.textContent = `Area ${snap.area.id}: ${snap.area.name}`;
    this.hudRefs.coins!.textContent = formatNumber(st.coins);
    this.hudRefs.rebirths!.textContent = `${st.rebirths}/10`;

    if (snap.comboCount > 1) {
      this.hudRefs.comboWrap!.style.display = 'flex';
      this.hudRefs.comboWrap!.textContent = `🔥 ${snap.comboCount}× COMBO (${snap.stats.comboMult.toFixed(1)}×) • ${snap.comboTimer.toFixed(1)}s`;
    } else {
      this.hudRefs.comboWrap!.style.display = 'none';
    }

    if (snap.activeBoss) {
      this.hudRefs.bossWrap!.style.display = 'block';
      this.hudRefs.bossName!.textContent = `👑 ${snap.activeBoss.name}`;
      this.hudRefs.bossHpText!.textContent = `${formatNumber(snap.activeBoss.hp)} / ${formatNumber(snap.activeBoss.maxHp)}`;
      this.hudRefs.bossFill!.style.width = `${Math.max(0, (snap.activeBoss.hp / snap.activeBoss.maxHp) * 100)}%`;
    } else {
      this.hudRefs.bossWrap!.style.display = 'none';
    }

    this.hudRefs.speciesName!.textContent = `LV ${sp.level} ${sp.name}`;
    this.hudRefs.attackStyle!.textContent = sp.attackStyle === 'slam' ? 'AOE SLAM' : sp.attackStyle === 'laser' ? 'LASER' : 'BITE';
    this.hudRefs.hpText!.textContent = `${formatNumber(snap.hp)} / ${formatNumber(snap.maxHp)}`;
    this.hudRefs.hpFill!.style.width = `${Math.max(0, Math.min(100, (snap.hp / Math.max(1, snap.maxHp)) * 100))}%`;

    if (st.level >= MAX_SPECIES_LEVEL) {
      this.hudRefs.xpText!.textContent = `MAX LV • Banked: ${formatNumber(st.bankedXp)}`;
      this.hudRefs.xpFill!.style.width = '100%';
    } else {
      this.hudRefs.xpText!.textContent = `${formatNumber(st.xp)} / ${formatNumber(sp.xpToNext)}`;
      this.hudRefs.xpFill!.style.width = `${Math.max(0, Math.min(100, (st.xp / Math.max(1, sp.xpToNext)) * 100))}%`;
    }

    // Nearby interactable banner
    if (snap.nearby) {
      this.hudRefs.interactBanner!.style.display = 'block';
      this.hudRefs.interactBanner!.innerHTML = `<div style="font-family:Outfit;font-weight:800;color:#fbbf24">${snap.nearby.label}</div><div style="font-size:12px;color:#e2e8f0">${snap.nearby.sublabel}</div>`;
    } else {
      this.hudRefs.interactBanner!.style.display = 'none';
    }

    // Ability cooldowns
    for (const ab of ACTIVE_ABILITIES) {
      const btn = this.hudRefs.abilityBtns?.get(ab.id);
      if (!btn) continue;
      const unlocked = st.talents.abilities[ab.id];
      const cd = snap.abilityCooldowns[ab.id] ?? 0;
      btn.classList.toggle('locked', !unlocked || cd > 0);
      btn.innerHTML = `<span class="key-badge">${ab.key}</span>${!unlocked ? '🔒 ' + ab.name : cd > 0 ? cd.toFixed(1) + 's' : ab.name}`;
    }
    const mythBtn = this.hudRefs.abilityBtns?.get('mythic_slam');
    if (mythBtn) {
      const cd = snap.abilityCooldowns['mythic_slam'] ?? 0;
      mythBtn.classList.toggle('locked', !snap.stats.hasMythicGear || cd > 0);
      mythBtn.innerHTML = `<span class="key-badge" style="background:#f43f5e">E</span>${!snap.stats.hasMythicGear ? '🔒 Mythic' : cd > 0 ? cd.toFixed(1) + 's' : 'Mythic Slam'}`;
    }

    // Draw Minimap
    const canvas = this.hudRefs.minimapCanvas;
    if (canvas) {
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, 128, 128);
      const scale = 56 / snap.area.arenaRadius;
      const cx = 64;
      const cy = 64;

      // Grid rings
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.arc(cx, cy, 54, 0, Math.PI * 2);
      ctx.stroke();

      for (const e of snap.minimapEntities) {
        const ex = cx + e.x * scale;
        const ey = cy + e.z * scale;
        ctx.fillStyle = e.kind === 'boss' ? '#fbbf24' : e.kind === 'food' ? '#34d399' : '#f43f5e';
        ctx.beginPath();
        ctx.arc(ex, ey, e.kind === 'boss' ? 4.2 : 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player dot
      const px = cx + snap.playerPos.x * scale;
      const py = cy + snap.playerPos.z * scale;
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private renderModalOnly(): void {
    const existing = this.root.querySelector('.modal-backdrop');
    if (existing) existing.remove();
    if (!this.activeModal) return;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop && this.activeModal !== 'delete_confirm') {
        this.closeModal();
      }
    });

    const card = document.createElement('div');
    card.className = this.activeModal === 'delete_confirm' || this.activeModal === 'offline' ? 'modal-card narrow' : 'modal-card';
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);

    if (this.activeModal === 'map') this.buildMapModal(card);
    else if (this.activeModal === 'rebirth') this.buildRebirthModal(card);
    else if (this.activeModal === 'pets') this.buildPetsModal(card);
    else if (this.activeModal === 'gear') this.buildGearModal(card);
    else if (this.activeModal === 'talents') this.buildTalentsModal(card);
    else if (this.activeModal === 'codex') this.buildCodexModal(card);
    else if (this.activeModal === 'settings') this.buildSettingsModal(card);
    else if (this.activeModal === 'delete_confirm') this.buildDeleteConfirmModal(card);
    else if (this.activeModal === 'offline') this.buildOfflineModal(card);
  }

  private buildMapModal(card: HTMLElement): void {
    const st = this.engine.state;
    card.innerHTML = `
      <div class="modal-header">
        <div class="modal-title">🗺️ World Map — 21 Underwater Realms</div>
        <button class="close-btn" id="m-close">✕</button>
      </div>
      <div class="modal-body">
        <div class="grid-3">
          ${AREAS.map((a) => {
            const unlocked = st.level >= a.unlockLevel || st.highestAreaUnlocked >= a.id;
            const current = st.currentArea === a.id;
            const boss = a.entities.find((e) => e.kind === 'boss');
            return `
              <div class="card-item ${current ? 'equipped' : ''} ${!unlocked ? 'locked-area' : ''}">
                <div class="row-between">
                  <strong>Area ${a.id}: ${a.name}</strong>
                  <span class="rarity-pill" style="color:${unlocked ? '#34d399' : '#f43f5e'}">LV ${a.unlockLevel}+</span>
                </div>
                <div class="muted">${a.subtitle}</div>
                <div class="muted">Boss: ${boss?.name ?? 'None'} (${formatNumber(boss?.maxHp ?? 0)} HP)</div>
                <button class="btn ${current ? 'btn-emerald' : 'btn-primary'} btn-sm" data-travel="${a.id}" ${!unlocked ? 'disabled' : ''}>
                  ${current ? '✓ Current Area' : unlocked ? 'Fast Travel' : `Locked (LV ${a.unlockLevel})`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
    card.querySelector('#m-close')?.addEventListener('click', () => this.closeModal());
    card.querySelectorAll('[data-travel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-travel'));
        this.engine.loadArea(id);
        this.closeModal();
        this.showToast(`Traveled to Area ${id}: ${getArea(id).name}`, 'info');
      });
    });
  }

  private buildRebirthModal(card: HTMLElement): void {
    const st = this.engine.state;
    const next = REBIRTH_TIERS[st.rebirths];
    const canRebirth = !!next && st.level >= next.requiredLevel;

    card.innerHTML = `
      <div class="modal-header">
        <div class="modal-title">✨ Rebirth Podium (10 Prestige Tiers)</div>
        <button class="close-btn" id="m-close">✕</button>
      </div>
      <div class="modal-body">
        <div class="card-item" style="margin-bottom:16px;border-color:rgba(251,191,36,0.45)">
          <div class="row-between">
            <div>
              <strong style="font-size:17px;color:#fde047">${next ? `Next Prestige: Rebirth #${next.tier}` : 'All 10 Rebirths Complete!'}</strong>
              <div class="muted" style="margin-top:4px">
                Resets Level, XP, and Current Area to LV 0 / Area 1.<br/>
                <strong style="color:#6ee7b7">Keeps ALL Coins, Pets, Equipment, Talents, and Achievements!</strong>
              </div>
            </div>
            ${
              next
                ? `<button class="btn btn-gold" id="btn-do-rebirth" ${!canRebirth ? 'disabled' : ''}>
                    ${canRebirth ? `✨ REBIRTH #${next.tier}` : `Requires LV ${next.requiredLevel} (Now LV ${st.level})`}
                  </button>`
                : ''
            }
          </div>
          ${next ? `<div style="font-size:13px;color:#38bdf8;font-weight:700">Reward: ${next.label}</div>` : ''}
        </div>

        <table class="rebirth-table">
          <thead><tr><th>Rebirth #</th><th>Required LV</th><th>Permanent Stacking Buffs</th><th>Status</th></tr></thead>
          <tbody>
            ${REBIRTH_TIERS.map((t) => {
              const done = st.rebirths >= t.tier;
              const isNext = st.rebirths + 1 === t.tier;
              return `
                <tr class="${done ? 'completed' : isNext ? 'current-target' : ''}">
                  <td><strong>#${t.tier}</strong></td>
                  <td>LV ${t.requiredLevel}</td>
                  <td>${t.label}</td>
                  <td>${done ? '✅ Active' : isNext ? '🎯 Next' : 'Locked'}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    card.querySelector('#m-close')?.addEventListener('click', () => this.closeModal());
    card.querySelector('#btn-do-rebirth')?.addEventListener('click', () => {
      if (this.engine.performRebirth()) {
        this.closeModal();
      }
    });
  }

  private buildPetsModal(card: HTMLElement): void {
    const st = this.engine.state;
    const stats = this.engine.getDerivedStats();
    const equippedCount = st.pets.filter((p) => p.equipped).length;
    const tab = this.modalSubTab === 'eggs' ? 'eggs' : 'inv';

    const filteredPets = st.pets
      .filter((p) => this.petRarityFilter === 'All' || p.rarity === this.petRarityFilter)
      .sort((a, b) => Number(b.equipped) - Number(a.equipped) || getPetEffectiveMult(b) - getPetEffectiveMult(a));

    card.innerHTML = `
      <div class="modal-header">
        <div class="modal-title">🥚 Pets (${equippedCount}/${stats.maxPetSlots} Equipped • ${st.pets.length} Total)</div>
        <button class="close-btn" id="m-close">✕</button>
      </div>
      <div class="modal-tabs">
        <button class="tab-btn ${tab === 'inv' ? 'active' : ''}" data-tab="inv">My Pets (${st.pets.length})</button>
        <button class="tab-btn ${tab === 'eggs' ? 'active' : ''}" data-tab="eggs">Area Eggs (25 Tiers)</button>
      </div>
      <div class="modal-body">
        ${
          tab === 'eggs'
            ? `
            ${
              this.lastHatchResults.length > 0
                ? `<div class="card-item" style="margin-bottom:14px;border-color:#38bdf8">
                    <strong>🎉 Latest Hatch Unboxing:</strong>
                    <div style="display:flex;flex-wrap:wrap;gap:8px">
                      ${this.lastHatchResults
                        .map(
                          (p) => `<span class="rarity-pill" style="color:${RARITY_COLORS[p.rarity]};border:1px solid ${RARITY_COLORS[p.rarity]}">${p.speciesName} (${p.rarity} • ×${p.baseMult})</span>`
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }
            <div class="grid-3">
              ${EGGS.map((egg, idx) => {
                const locked = egg.areaId > st.highestAreaUnlocked;
                return `
                  <div class="card-item ${locked ? 'locked-area' : ''}">
                    <div class="row-between">
                      <strong>${egg.name}</strong>
                      <span class="muted">Area ${egg.areaId}</span>
                    </div>
                    <div class="muted">Base Mult: ×${egg.baseMultiplier} • Cost: 🪙 ${formatNumber(egg.cost)}</div>
                    <div class="row-between">
                      <button class="btn btn-primary btn-sm" data-hatch="${idx}" data-qty="1" ${locked || st.coins < egg.cost ? 'disabled' : ''}>Hatch ×1</button>
                      <button class="btn btn-gold btn-sm" data-hatch="${idx}" data-qty="5" ${locked || st.coins < egg.cost * 5 ? 'disabled' : ''}>Hatch ×5</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `
            : `
            <div class="row-between" style="margin-bottom:12px;flex-wrap:wrap">
              <div style="display:flex;gap:8px;align-items:center">
                <button class="btn btn-gold btn-sm" id="btn-merge-all">⚡ Merge Everything</button>
                <button class="btn btn-emerald btn-sm" id="btn-equip-best-pets">★ Equip Best</button>
              </div>
              <select class="input-field" id="sel-pet-filter">
                <option value="All">All Rarities</option>
                ${RARITY_ORDER.map((r) => `<option value="${r}" ${this.petRarityFilter === r ? 'selected' : ''}>${r}</option>`).join('')}
              </select>
            </div>
            ${
              filteredPets.length === 0
                ? `<div class="muted" style="text-align:center;padding:30px">No pets yet! Switch to <strong>Area Eggs</strong> to hatch your first companions.</div>`
                : `<div class="grid-3">
                  ${filteredPets
                    .map((p) => {
                      const mult = getPetEffectiveMult(p);
                      const tierLbl = p.mergeTier > 0 ? ` ${toRoman(p.mergeTier)}` : '';
                      return `
                        <div class="card-item ${p.equipped ? 'equipped' : ''}">
                          <div class="row-between">
                            <strong>${p.speciesName}${tierLbl}</strong>
                            <span class="rarity-pill" style="color:${RARITY_COLORS[p.rarity]}">${p.rarity}</span>
                          </div>
                          <div style="font-size:13px;color:#38bdf8;font-weight:700">×${mult.toFixed(2)} Power • EVO ${p.evoTier} (+${p.evoTier * 6}%)</div>
                          <div class="row-between">
                            <button class="btn ${p.equipped ? 'btn-ghost' : 'btn-emerald'} btn-sm" data-pet-eq="${p.uid}">${p.equipped ? 'Unequip' : 'Equip'}</button>
                            <div style="display:flex;gap:4px">
                              <button class="btn btn-ghost btn-sm" data-pet-lock="${p.uid}" title="Favorite/Lock">${p.locked ? '🔒' : '🔓'}</button>
                              <button class="btn btn-danger btn-sm" data-pet-del="${p.uid}" ${p.locked ? 'disabled' : ''}>🗑️</button>
                            </div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
            }
          `
        }
      </div>
    `;

    card.querySelector('#m-close')?.addEventListener('click', () => this.closeModal());
    card.querySelectorAll('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => this.openModal('pets', b.getAttribute('data-tab')!))
    );

    card.querySelectorAll('[data-hatch]').forEach((b) => {
      b.addEventListener('click', () => {
        const idx = Number(b.getAttribute('data-hatch'));
        const qty = Number(b.getAttribute('data-qty'));
        const egg = EGGS[idx];
        const totalCost = egg.cost * qty;
        if (st.coins < totalCost) return;
        st.coins -= totalCost;
        const hatched: PetInstance[] = [];
        for (let i = 0; i < qty; i++) {
          const pet = hatchEggRoll(idx, stats.luckMult);
          const eqCount = st.pets.filter((p) => p.equipped).length;
          if (eqCount < stats.maxPetSlots) pet.equipped = true;
          st.pets.push(pet);
          hatched.push(pet);
          st.stats.eggsHatched += 1;
          if (!st.codex.pets.includes(pet.speciesName)) st.codex.pets.push(pet.speciesName);
          for (const q of st.dailyQuests) {
            if (q.type === 'hatch' && !q.claimed) q.progress = Math.min(q.target, q.progress + 1);
          }
        }
        this.lastHatchResults = hatched;
        this.engine.audio.playChime('hatch');
        this.engine.rebuildPetMeshes();
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      });
    });

    card.querySelector('#btn-merge-all')?.addEventListener('click', () => {
      const merged = mergeAllPets(st);
      if (merged > 0) {
        this.engine.audio.playChime('evolve');
        this.showToast(`Merged ${merged} pet tier(s)!`, 'gold');
        this.engine.rebuildPetMeshes();
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      } else {
        this.showToast('Need 3 unlocked identical pets of the same tier to merge.', 'info');
      }
    });

    card.querySelector('#btn-equip-best-pets')?.addEventListener('click', () => {
      st.pets.forEach((p) => (p.equipped = false));
      const sorted = [...st.pets].sort((a, b) => getPetEffectiveMult(b) - getPetEffectiveMult(a));
      sorted.slice(0, stats.maxPetSlots).forEach((p) => (p.equipped = true));
      this.engine.rebuildPetMeshes();
      this.engine.saveManager.save(st);
      this.renderModalOnly();
    });

    card.querySelector('#sel-pet-filter')?.addEventListener('change', (e) => {
      this.petRarityFilter = (e.target as HTMLSelectElement).value as Rarity | 'All';
      this.renderModalOnly();
    });

    card.querySelectorAll('[data-pet-eq]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = st.pets.find((x) => x.uid === b.getAttribute('data-pet-eq'));
        if (!p) return;
        if (p.equipped) {
          p.equipped = false;
        } else if (st.pets.filter((x) => x.equipped).length < stats.maxPetSlots) {
          p.equipped = true;
        } else {
          this.showToast(`All ${stats.maxPetSlots} pet slots are full!`, 'danger');
          return;
        }
        this.engine.rebuildPetMeshes();
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      });
    });

    card.querySelectorAll('[data-pet-lock]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = st.pets.find((x) => x.uid === b.getAttribute('data-pet-lock'));
        if (p) {
          p.locked = !p.locked;
          this.engine.saveManager.save(st);
          this.renderModalOnly();
        }
      });
    });

    card.querySelectorAll('[data-pet-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-pet-del');
        st.pets = st.pets.filter((x) => x.uid !== id || x.locked);
        this.engine.rebuildPetMeshes();
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      });
    });
  }

  private buildGearModal(card: HTMLElement): void {
    const st = this.engine.state;
    const stats = this.engine.getDerivedStats();
    const equippedCount = st.gear.filter((g) => g.equipped).length;
    const tab = this.modalSubTab === 'chests' ? 'chests' : 'inv';

    card.innerHTML = `
      <div class="modal-header">
        <div class="modal-title">🛡️ Equipment (${equippedCount}/${stats.maxGearSlots} Equipped • ${st.gear.length} Items)</div>
        <button class="close-btn" id="m-close">✕</button>
      </div>
      <div class="modal-tabs">
        <button class="tab-btn ${tab === 'inv' ? 'active' : ''}" data-tab="inv">My Gear (${st.gear.length})</button>
        <button class="tab-btn ${tab === 'chests' ? 'active' : ''}" data-tab="chests">Area Chests (Area 2–21)</button>
      </div>
      <div class="modal-body">
        ${
          tab === 'chests'
            ? `
            <div class="row-between" style="margin-bottom:12px">
              <span class="muted">Auto-Salvage drops at or below rarity:</span>
              <select class="input-field" id="sel-autosalvage">
                <option value="None" ${st.autoSalvageRarity === 'None' ? 'selected' : ''}>Off</option>
                ${RARITY_ORDER.slice(0, 4).map((r) => `<option value="${r}" ${st.autoSalvageRarity === r ? 'selected' : ''}>${r}</option>`).join('')}
              </select>
            </div>
            ${
              this.lastChestResults.length > 0
                ? `<div class="card-item" style="margin-bottom:14px;border-color:#fbbf24">
                    <strong>🎁 Latest Chest Drops:</strong>
                    <div style="display:flex;flex-wrap:wrap;gap:8px">
                      ${this.lastChestResults
                        .map(
                          (g) => `<span class="rarity-pill" style="color:${RARITY_COLORS[g.rarity]};border:1px solid ${RARITY_COLORS[g.rarity]}">${g.name} (${g.rarity})</span>`
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }
            <div class="grid-3">
              ${CHESTS.map((chest, idx) => {
                const locked = chest.areaId > st.highestAreaUnlocked;
                return `
                  <div class="card-item ${locked ? 'locked-area' : ''}">
                    <div class="row-between">
                      <strong>${chest.name}</strong>
                      <span class="muted">Area ${chest.areaId}</span>
                    </div>
                    <div class="muted">Power: ×${chest.areaPowerMult} • 🪙 ${formatNumber(chest.cost)}</div>
                    <div class="row-between">
                      <button class="btn btn-primary btn-sm" data-chest="${idx}" data-qty="1" ${locked || st.coins < chest.cost ? 'disabled' : ''}>×1</button>
                      <button class="btn btn-gold btn-sm" data-chest="${idx}" data-qty="5" ${locked || st.coins < chest.cost * 5 ? 'disabled' : ''}>×5</button>
                      <button class="btn btn-emerald btn-sm" data-chest="${idx}" data-qty="max" ${locked || st.coins < chest.cost ? 'disabled' : ''}>Max</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `
            : `
            <div class="row-between" style="margin-bottom:12px;flex-wrap:wrap">
              <button class="btn btn-emerald btn-sm" id="btn-equip-best-gear">★ Equip Best</button>
              <button class="btn btn-danger btn-sm" id="btn-clean-gear">🗑️ Salvage All Unequipped</button>
            </div>
            ${
              st.gear.length === 0
                ? `<div class="muted" style="text-align:center;padding:30px">Equipment Chests unlock in <strong>Area 2 (Deeper Waters)</strong>! Equip a Mythical item to unlock <strong>Mythic Slam [E]</strong>.</div>`
                : `<div class="grid-3">
                  ${st.gear
                    .map((g) => {
                      const eff = getGearEffectiveStats(g);
                      return `
                        <div class="card-item ${g.equipped ? 'equipped' : ''}">
                          <div class="row-between">
                            <strong>${g.name}</strong>
                            <span class="rarity-pill" style="color:${RARITY_COLORS[g.rarity]}">${g.rarity}</span>
                          </div>
                          ${g.element ? `<div style="font-size:11px;font-weight:700;color:${ELEMENT_COLORS[g.element]}">✦ ${g.element} Affix</div>` : ''}
                          <div class="muted" style="line-height:1.5">
                            ${eff.damage > 0 ? `+${formatPercent(eff.damage)} ATK<br/>` : ''}
                            ${eff.hp > 0 ? `+${formatPercent(eff.hp)} HP<br/>` : ''}
                            ${eff.xp > 0 ? `+${formatPercent(eff.xp)} XP<br/>` : ''}
                            ${eff.coins > 0 ? `+${formatPercent(eff.coins)} Coins` : ''}
                          </div>
                          <div class="row-between">
                            <button class="btn ${g.equipped ? 'btn-ghost' : 'btn-emerald'} btn-sm" data-gear-eq="${g.uid}">${g.equipped ? 'Unequip' : 'Equip'}</button>
                            <div style="display:flex;gap:4px">
                              <button class="btn btn-ghost btn-sm" data-gear-lock="${g.uid}">${g.locked ? '🔒' : '🔓'}</button>
                              <button class="btn btn-danger btn-sm" data-gear-del="${g.uid}" ${g.locked ? 'disabled' : ''}>🗑️</button>
                            </div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
            }
          `
        }
      </div>
    `;

    card.querySelector('#m-close')?.addEventListener('click', () => this.closeModal());
    card.querySelectorAll('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => this.openModal('gear', b.getAttribute('data-tab')!))
    );

    card.querySelector('#sel-autosalvage')?.addEventListener('change', (e) => {
      st.autoSalvageRarity = (e.target as HTMLSelectElement).value as Rarity | 'None';
      this.engine.saveManager.save(st);
    });

    card.querySelectorAll('[data-chest]').forEach((b) => {
      b.addEventListener('click', () => {
        const idx = Number(b.getAttribute('data-chest'));
        const qtyRaw = b.getAttribute('data-qty')!;
        const chest = CHESTS[idx];
        const qty = qtyRaw === 'max' ? Math.min(25, Math.floor(st.coins / chest.cost)) : Number(qtyRaw);
        if (qty <= 0 || st.coins < chest.cost * qty) return;
        st.coins -= chest.cost * qty;

        const salvageIdx = st.autoSalvageRarity === 'None' ? -1 : RARITY_ORDER.indexOf(st.autoSalvageRarity);
        const rolled: GearInstance[] = [];
        for (let i = 0; i < qty; i++) {
          const item = rollChestGear(idx, stats.luckMult);
          st.stats.chestsOpened += 1;
          const itemIdx = RARITY_ORDER.indexOf(item.rarity);
          if (salvageIdx >= 0 && itemIdx <= salvageIdx) {
            st.coins += Math.round(chest.cost * 0.2);
          } else {
            st.gear.push(item);
            rolled.push(item);
          }
        }
        this.lastChestResults = rolled.slice(0, 8);
        this.engine.audio.playChime('chest');
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      });
    });

    card.querySelector('#btn-equip-best-gear')?.addEventListener('click', () => {
      st.gear.forEach((g) => (g.equipped = false));
      const score = (g: GearInstance) => {
        const e = getGearEffectiveStats(g);
        return e.damage * 2 + e.xp + e.coins + e.hp;
      };
      [...st.gear]
        .sort((a, b) => score(b) - score(a))
        .slice(0, stats.maxGearSlots)
        .forEach((g) => (g.equipped = true));
      this.engine.saveManager.save(st);
      this.renderModalOnly();
    });

    card.querySelector('#btn-clean-gear')?.addEventListener('click', () => {
      st.gear = st.gear.filter((g) => g.equipped || g.locked);
      this.engine.saveManager.save(st);
      this.renderModalOnly();
    });

    card.querySelectorAll('[data-gear-eq]').forEach((b) => {
      b.addEventListener('click', () => {
        const g = st.gear.find((x) => x.uid === b.getAttribute('data-gear-eq'));
        if (!g) return;
        if (g.equipped) g.equipped = false;
        else if (st.gear.filter((x) => x.equipped).length < stats.maxGearSlots) g.equipped = true;
        else {
          this.showToast(`All ${stats.maxGearSlots} equipment slots are full!`, 'danger');
          return;
        }
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      });
    });

    card.querySelectorAll('[data-gear-lock]').forEach((b) => {
      b.addEventListener('click', () => {
        const g = st.gear.find((x) => x.uid === b.getAttribute('data-gear-lock'));
        if (g) {
          g.locked = !g.locked;
          this.engine.saveManager.save(st);
          this.renderModalOnly();
        }
      });
    });

    card.querySelectorAll('[data-gear-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-gear-del');
        st.gear = st.gear.filter((x) => x.uid !== id || x.locked);
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      });
    });
  }

  private buildTalentsModal(card: HTMLElement): void {
    const st = this.engine.state;
    const tab = this.modalSubTab === 'boosts' ? 'boosts' : 'talents';

    const atkCost = getTalentCost('atk', st.talents.atk);
    const coinsCost = getTalentCost('coins', st.talents.coins);
    const xpCost = getTalentCost('xp', st.talents.xp);
    const spdCost = getTalentCost('attackSpeed', st.talents.attackSpeed);
    const nextPetSlotCost = PET_SLOT_COSTS[st.talents.petSlotsUnlocked];
    const nextGearSlotCost = GEAR_SLOT_COSTS[st.talents.gearSlotsUnlocked];

    card.innerHTML = `
      <div class="modal-header">
        <div class="modal-title">⚡ Talents, Abilities & Boost Shop</div>
        <button class="close-btn" id="m-close">✕</button>
      </div>
      <div class="modal-tabs">
        <button class="tab-btn ${tab === 'talents' ? 'active' : ''}" data-tab="talents">Talents & Unlocks</button>
        <button class="tab-btn ${tab === 'boosts' ? 'active' : ''}" data-tab="boosts">Boost Shop (Coins)</button>
      </div>
      <div class="modal-body">
        ${
          tab === 'boosts'
            ? `
            <div class="grid-2">
              ${BOOSTS.map((b) => {
                const rem = Math.max(0, Math.floor(((st.activeBoosts[b.id] ?? 0) - Date.now()) / 1000));
                return `
                  <div class="card-item">
                    <div class="row-between">
                      <strong style="color:${b.color}">${b.name}</strong>
                      ${rem > 0 ? `<span class="rarity-pill" style="color:#34d399">${formatDuration(rem)}</span>` : ''}
                    </div>
                    <div class="muted">${b.description}</div>
                    <button class="btn btn-gold btn-sm" data-boost="${b.id}" ${st.coins < b.costCoins ? 'disabled' : ''}>
                      Buy for 🪙 ${formatNumber(b.costCoins)}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          `
            : `
            <div class="row-between" style="margin-bottom:14px">
              <span class="muted">Coins Available: <strong style="color:#fbbf24">🪙 ${formatNumber(st.coins)}</strong></span>
              <button class="toggle-chip ${st.talents.autoBuyTalents ? 'active' : ''}" id="btn-autobuy-talents">
                🤖 Auto-Buy Talents: ${st.talents.autoBuyTalents ? 'ON' : 'OFF'}
              </button>
            </div>

            <div class="grid-2" style="margin-bottom:16px">
              <div class="card-item">
                <div class="row-between"><strong>⚔️ Attack Talent</strong><span>${st.talents.atk} / 75</span></div>
                <div class="muted">+1% Attack Damage per level (Now +${st.talents.atk}%)</div>
                <button class="btn btn-primary btn-sm" data-tal="atk" ${st.talents.atk >= 75 || st.coins < atkCost ? 'disabled' : ''}>
                  ${st.talents.atk >= 75 ? 'MAXED' : `Upgrade • 🪙 ${formatNumber(atkCost)}`}
                </button>
              </div>
              <div class="card-item">
                <div class="row-between"><strong>🪙 Coins Talent</strong><span>${st.talents.coins} / 75</span></div>
                <div class="muted">+1% Coin Gain per level (Now +${st.talents.coins}%)</div>
                <button class="btn btn-primary btn-sm" data-tal="coins" ${st.talents.coins >= 75 || st.coins < coinsCost ? 'disabled' : ''}>
                  ${st.talents.coins >= 75 ? 'MAXED' : `Upgrade • 🪙 ${formatNumber(coinsCost)}`}
                </button>
              </div>
              <div class="card-item">
                <div class="row-between"><strong>📘 XP Talent</strong><span>${st.talents.xp} / 25</span></div>
                <div class="muted">+1% XP Gain per level (Unlocks Area 3)</div>
                <button class="btn btn-primary btn-sm" data-tal="xp" ${st.highestAreaUnlocked < 3 || st.talents.xp >= 25 || st.coins < xpCost ? 'disabled' : ''}>
                  ${st.highestAreaUnlocked < 3 ? 'Unlock Area 3' : st.talents.xp >= 25 ? 'MAXED' : `Upgrade • 🪙 ${formatNumber(xpCost)}`}
                </button>
              </div>
              <div class="card-item">
                <div class="row-between"><strong>⚡ Attack Speed</strong><span>${st.talents.attackSpeed} / 50</span></div>
                <div class="muted">-1% Attack Cooldown per level</div>
                <button class="btn btn-primary btn-sm" data-tal="attackSpeed" ${st.talents.attackSpeed >= 50 || st.coins < spdCost ? 'disabled' : ''}>
                  ${st.talents.attackSpeed >= 50 ? 'MAXED' : `Upgrade • 🪙 ${formatNumber(spdCost)}`}
                </button>
              </div>
              <div class="card-item">
                <div class="row-between"><strong>🥚 Pet Slot Unlock</strong><span>${3 + st.talents.petSlotsUnlocked} / 12</span></div>
                <div class="muted">Equip an additional Pet companion</div>
                <button class="btn btn-gold btn-sm" id="btn-buy-petslot" ${!nextPetSlotCost || st.coins < nextPetSlotCost ? 'disabled' : ''}>
                  ${!nextPetSlotCost ? 'ALL 12 UNLOCKED' : `Unlock Slot • 🪙 ${formatNumber(nextPetSlotCost)}`}
                </button>
              </div>
              <div class="card-item">
                <div class="row-between"><strong>🛡️ Gear Slot Unlock</strong><span>${3 + st.talents.gearSlotsUnlocked} / 7</span></div>
                <div class="muted">Equip an additional Equipment piece</div>
                <button class="btn btn-gold btn-sm" id="btn-buy-gearslot" ${!nextGearSlotCost || st.coins < nextGearSlotCost ? 'disabled' : ''}>
                  ${!nextGearSlotCost ? 'ALL 7 UNLOCKED' : `Unlock Slot • 🪙 ${formatNumber(nextGearSlotCost)}`}
                </button>
              </div>
            </div>

            <h3 style="font-family:Outfit;margin-bottom:10px">Active Combat Abilities (Keys 1–4)</h3>
            <div class="grid-2">
              ${ACTIVE_ABILITIES.map((a) => {
                const owned = st.talents.abilities[a.id];
                return `
                  <div class="card-item ${owned ? 'equipped' : ''}">
                    <div class="row-between">
                      <strong style="color:${a.color}">[${a.key}] ${a.name}</strong>
                      <span class="muted">${a.cooldown}s CD</span>
                    </div>
                    <div class="muted">${a.description}</div>
                    <button class="btn ${owned ? 'btn-emerald' : 'btn-primary'} btn-sm" data-buy-ab="${a.id}" ${owned || st.coins < a.cost ? 'disabled' : ''}>
                      ${owned ? '✓ Unlocked' : `Unlock • 🪙 ${formatNumber(a.cost)}`}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          `
        }
      </div>
    `;

    card.querySelector('#m-close')?.addEventListener('click', () => this.closeModal());
    card.querySelectorAll('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => this.openModal('talents', b.getAttribute('data-tab')!))
    );

    card.querySelector('#btn-autobuy-talents')?.addEventListener('click', () => {
      st.talents.autoBuyTalents = !st.talents.autoBuyTalents;
      this.engine.saveManager.save(st);
      this.renderModalOnly();
    });

    card.querySelectorAll('[data-tal]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = b.getAttribute('data-tal') as 'atk' | 'coins' | 'xp' | 'attackSpeed';
        const cost = getTalentCost(t, st.talents[t]);
        if (st.coins < cost) return;
        st.coins -= cost;
        st.talents[t] += 1;
        this.engine.audio.playChime('click');
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      });
    });

    card.querySelector('#btn-buy-petslot')?.addEventListener('click', () => {
      const cost = PET_SLOT_COSTS[st.talents.petSlotsUnlocked];
      if (!cost || st.coins < cost) return;
      st.coins -= cost;
      st.talents.petSlotsUnlocked += 1;
      this.engine.audio.playChime('evolve');
      this.engine.saveManager.save(st);
      this.renderModalOnly();
    });

    card.querySelector('#btn-buy-gearslot')?.addEventListener('click', () => {
      const cost = GEAR_SLOT_COSTS[st.talents.gearSlotsUnlocked];
      if (!cost || st.coins < cost) return;
      st.coins -= cost;
      st.talents.gearSlotsUnlocked += 1;
      this.engine.audio.playChime('evolve');
      this.engine.saveManager.save(st);
      this.renderModalOnly();
    });

    card.querySelectorAll('[data-buy-ab]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-buy-ab') as 'ice_spike' | 'fireball' | 'charge' | 'boss_sword';
        const ab = ACTIVE_ABILITIES.find((x) => x.id === id)!;
        if (st.talents.abilities[id] || st.coins < ab.cost) return;
        st.coins -= ab.cost;
        st.talents.abilities[id] = true;
        this.engine.audio.playChime('evolve');
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      });
    });

    card.querySelectorAll('[data-boost]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-boost')!;
        const def = BOOSTS.find((x) => x.id === id)!;
        if (st.coins < def.costCoins) return;
        st.coins -= def.costCoins;
        const base = Math.max(Date.now(), st.activeBoosts[id] ?? 0);
        st.activeBoosts[id] = base + def.durationSec * 1000;
        this.engine.audio.playChime('coin');
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      });
    });
  }

  private buildCodexModal(card: HTMLElement): void {
    const st = this.engine.state;
    const tab = this.modalSubTab === 'ach' ? 'ach' : this.modalSubTab === 'codex' ? 'codex' : this.modalSubTab === 'log' ? 'log' : 'daily';
    const today = todayKey();
    const canClaimDaily = st.dailyLogin.lastClaimDate !== today;
    const nextDay = (st.dailyLogin.streak % 7) + 1;

    card.innerHTML = `
      <div class="modal-header">
        <div class="modal-title">📖 Quests, Achievements & Codex</div>
        <button class="close-btn" id="m-close">✕</button>
      </div>
      <div class="modal-tabs">
        <button class="tab-btn ${tab === 'daily' ? 'active' : ''}" data-tab="daily">Daily Login & Quests</button>
        <button class="tab-btn ${tab === 'ach' ? 'active' : ''}" data-tab="ach">Achievements (${st.claimedAchievements.length}/${ACHIEVEMENTS.length})</button>
        <button class="tab-btn ${tab === 'codex' ? 'active' : ''}" data-tab="codex">Species Codex (${st.codex.species.length}/${SPECIES_LIST.length})</button>
        <button class="tab-btn ${tab === 'log' ? 'active' : ''}" data-tab="log">Event Log</button>
      </div>
      <div class="modal-body">
        ${
          tab === 'daily'
            ? `
            <div class="card-item" style="margin-bottom:16px;border-color:rgba(251,191,36,0.4)">
              <div class="row-between">
                <div>
                  <strong>📅 Daily Login Streak: Day ${st.dailyLogin.streak}</strong>
                  <div class="muted">Next Reward (Day ${nextDay}): ${DAILY_LOGIN_REWARDS[nextDay - 1].label}</div>
                </div>
                <button class="btn btn-gold btn-sm" id="btn-claim-daily" ${!canClaimDaily ? 'disabled' : ''}>
                  ${canClaimDaily ? 'Claim Daily Reward' : '✓ Claimed Today'}
                </button>
              </div>
            </div>
            <div class="grid-2">
              ${st.dailyQuests
                .map((q) => {
                  const ready = q.progress >= q.target && !q.claimed;
                  return `
                    <div class="card-item ${q.claimed ? 'equipped' : ''}">
                      <div class="row-between"><strong>${q.title}</strong><span>${q.progress}/${q.target}</span></div>
                      <div class="muted">Reward: 🪙 ${formatNumber(q.rewardCoins)}</div>
                      <button class="btn ${ready ? 'btn-gold' : 'btn-ghost'} btn-sm" data-claim-q="${q.id}" ${!ready ? 'disabled' : ''}>
                        ${q.claimed ? '✓ Claimed' : ready ? 'Claim Reward' : 'In Progress'}
                      </button>
                    </div>
                  `;
                })
                .join('')}
            </div>
          `
            : tab === 'ach'
            ? `
            <div class="grid-2">
              ${ACHIEVEMENTS.map((a) => {
                const claimed = st.claimedAchievements.includes(a.id);
                const val =
                  a.stat === 'totalKills' ? st.stats.totalKills :
                  a.stat === 'bossKills' ? st.stats.bossKills :
                  a.stat === 'maxLevel' ? st.stats.maxLevelEver :
                  a.stat === 'rebirths' ? st.rebirths :
                  a.stat === 'eggsHatched' ? st.stats.eggsHatched :
                  a.stat === 'chestsOpened' ? st.stats.chestsOpened : st.stats.maxCombo;
                const ready = val >= a.target && !claimed;
                return `
                  <div class="card-item ${claimed ? 'equipped' : ''}">
                    <div class="row-between"><strong>🏆 ${a.title}</strong><span class="muted">${Math.min(val, a.target)}/${a.target}</span></div>
                    <div class="muted">${a.description}</div>
                    <div style="font-size:12px;color:#38bdf8;font-weight:700">Permanent: ${a.permBonusDesc} • 🪙 ${formatNumber(a.rewardCoins)}</div>
                    <button class="btn ${ready ? 'btn-gold' : 'btn-ghost'} btn-sm" data-claim-ach="${a.id}" ${!ready ? 'disabled' : ''}>
                      ${claimed ? '✓ Unlocked' : ready ? 'Claim Bonus' : 'Locked'}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          `
            : tab === 'codex'
            ? `
            <div class="grid-3">
              ${SPECIES_LIST.slice(0, Math.min(SPECIES_LIST.length, Math.max(25, st.stats.maxLevelEver + 8)))
                .map((sp) => {
                  const known = st.codex.species.includes(sp.level);
                  return `
                    <div class="card-item ${known ? 'equipped' : 'locked-area'}">
                      <strong>LV ${sp.level}: ${known ? sp.name : '???'}</strong>
                      <div class="muted">${known ? `ATK ${formatNumber(sp.baseDamage)} • HP ${formatNumber(sp.baseMaxHp)} • ${sp.attackStyle.toUpperCase()}` : 'Undiscovered Species'}</div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          `
            : `
            <div style="display:flex;flex-direction:column;gap:8px">
              ${st.eventLog
                .map((ev) => `<div class="card-item" style="padding:10px 14px"><div class="row-between"><span>${ev.text}</span><span class="muted">${new Date(ev.time).toLocaleTimeString()}</span></div></div>`)
                .join('')}
            </div>
          `
        }
      </div>
    `;

    card.querySelector('#m-close')?.addEventListener('click', () => this.closeModal());
    card.querySelectorAll('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => this.openModal('codex', b.getAttribute('data-tab')!))
    );

    card.querySelector('#btn-claim-daily')?.addEventListener('click', () => {
      if (!canClaimDaily) return;
      const rew = DAILY_LOGIN_REWARDS[nextDay - 1];
      st.dailyLogin.streak += 1;
      st.dailyLogin.lastClaimDate = today;
      st.coins += rew.coins;
      this.engine.audio.playChime('coin');
      this.showToast(`Daily Login Day ${st.dailyLogin.streak}: +${formatNumber(rew.coins)} Coins!`, 'gold');
      this.engine.saveManager.save(st);
      this.renderModalOnly();
    });

    card.querySelectorAll('[data-claim-q]').forEach((b) => {
      b.addEventListener('click', () => {
        const q = st.dailyQuests.find((x) => x.id === b.getAttribute('data-claim-q'));
        if (!q || q.claimed || q.progress < q.target) return;
        q.claimed = true;
        st.coins += q.rewardCoins;
        this.engine.audio.playChime('coin');
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      });
    });

    card.querySelectorAll('[data-claim-ach]').forEach((b) => {
      b.addEventListener('click', () => {
        const a = ACHIEVEMENTS.find((x) => x.id === b.getAttribute('data-claim-ach'));
        if (!a || st.claimedAchievements.includes(a.id)) return;
        st.claimedAchievements.push(a.id);
        st.coins += a.rewardCoins;
        this.engine.audio.playChime('evolve');
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      });
    });
  }

  private buildSettingsModal(card: HTMLElement): void {
    const st = this.engine.state;
    const stats = this.engine.getDerivedStats();

    card.innerHTML = `
      <div class="modal-header">
        <div class="modal-title">⚙️ Settings & Save Data</div>
        <button class="close-btn" id="m-close">✕</button>
      </div>
      <div class="modal-body">
        <div class="grid-2" style="margin-bottom:16px">
          <div class="card-item">
            <strong>🔊 Audio Controls</strong>
            <label class="muted">Music Volume (${Math.round(st.settings.musicVolume * 100)}%)</label>
            <input type="range" id="rng-music" min="0" max="1" step="0.05" value="${st.settings.musicVolume}" />
            <label class="muted">SFX Volume (${Math.round(st.settings.sfxVolume * 100)}%)</label>
            <input type="range" id="rng-sfx" min="0" max="1" step="0.05" value="${st.settings.sfxVolume}" />
            <button class="btn btn-ghost btn-sm" id="btn-set-mute">${st.settings.muted ? '🔇 Unmute All' : '🔊 Mute All'}</button>
          </div>

          <div class="card-item">
            <strong>📊 Current Live Stats</strong>
            <div class="muted" style="line-height:1.6">
              Attack Power: <strong style="color:#f8fafc">${formatNumber(stats.damage)}</strong><br/>
              Max HP: <strong style="color:#34d399">${formatNumber(stats.maxHp)}</strong><br/>
              XP Multiplier: <strong style="color:#38bdf8">×${stats.xpMult.toFixed(2)}</strong><br/>
              Coin Multiplier: <strong style="color:#fbbf24">×${stats.coinMult.toFixed(2)}</strong><br/>
              Swim Speed: <strong style="color:#f8fafc">${stats.moveSpeed.toFixed(1)}</strong> • Defense: <strong>${Math.round(stats.defense * 100)}%</strong>
            </div>
          </div>
        </div>

        <div class="card-item" style="margin-bottom:16px">
          <strong>🤖 Auto-Cast Active Abilities</strong>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            ${(['ice_spike', 'fireball', 'charge', 'boss_sword', 'mythic_slam'] as const)
              .map(
                (id) => `<button class="toggle-chip ${st.settings.autoCast[id] ? 'active' : ''}" data-autocast="${id}">${id.replace('_', ' ').toUpperCase()}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="card-item" style="border-color:rgba(244,63,94,0.4)">
          <strong>💾 Save Data Management</strong>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:4px">
            <button class="btn btn-emerald btn-sm" id="btn-save-now">💾 Save Now</button>
            <button class="btn btn-primary btn-sm" id="btn-export-save">📋 Copy Export Code</button>
            <button class="btn btn-ghost btn-sm" id="btn-import-save">📥 Import Save Code</button>
            <button class="btn btn-ghost btn-sm" id="btn-to-title">🏠 Title Screen</button>
            <button class="btn btn-danger btn-sm" id="btn-open-delete">🗑️ Delete Save Data</button>
          </div>
          <textarea id="txt-import" class="input-field" rows="2" placeholder="Paste exported save code here to import..." style="width:100%;margin-top:8px"></textarea>
        </div>
      </div>
    `;

    card.querySelector('#m-close')?.addEventListener('click', () => this.closeModal());

    card.querySelector('#rng-music')?.addEventListener('input', (e) => {
      st.settings.musicVolume = Number((e.target as HTMLInputElement).value);
      this.engine.audio.setVolumes(st.settings.musicVolume, st.settings.sfxVolume, st.settings.muted);
      this.engine.saveManager.save(st);
    });
    card.querySelector('#rng-sfx')?.addEventListener('input', (e) => {
      st.settings.sfxVolume = Number((e.target as HTMLInputElement).value);
      this.engine.audio.setVolumes(st.settings.musicVolume, st.settings.sfxVolume, st.settings.muted);
      this.engine.saveManager.save(st);
    });
    card.querySelector('#btn-set-mute')?.addEventListener('click', () => {
      st.settings.muted = !st.settings.muted;
      this.engine.audio.setVolumes(st.settings.musicVolume, st.settings.sfxVolume, st.settings.muted);
      this.engine.saveManager.save(st);
      this.renderModalOnly();
    });

    card.querySelectorAll('[data-autocast]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-autocast') as keyof typeof st.settings.autoCast;
        st.settings.autoCast[id] = !st.settings.autoCast[id];
        this.engine.saveManager.save(st);
        this.renderModalOnly();
      });
    });

    card.querySelector('#btn-save-now')?.addEventListener('click', () => {
      this.engine.saveManager.save(st);
      this.showToast('Game saved!', 'info');
    });

    card.querySelector('#btn-export-save')?.addEventListener('click', () => {
      const code = this.engine.saveManager.exportSave(st);
      navigator.clipboard?.writeText(code).catch(() => {});
      (card.querySelector('#txt-import') as HTMLTextAreaElement).value = code;
      this.showToast('Save code copied to clipboard!', 'gold');
    });

    card.querySelector('#btn-import-save')?.addEventListener('click', () => {
      const val = (card.querySelector('#txt-import') as HTMLTextAreaElement).value;
      const loaded = this.engine.saveManager.importSave(val);
      if (loaded) {
        this.engine.replaceState(loaded);
        this.closeModal();
        this.showToast('Save imported successfully!', 'gold');
      } else {
        this.showToast('Invalid save code.', 'danger');
      }
    });

    card.querySelector('#btn-to-title')?.addEventListener('click', () => {
      this.engine.saveManager.save(st);
      this.closeModal();
      this.onTitleScreen = true;
      this.engine.setTitleScreenMode(true);
      this.render();
    });

    card.querySelector('#btn-open-delete')?.addEventListener('click', () => {
      this.deleteReturnToTitle = true;
      this.openModal('delete_confirm');
    });
  }

  private buildDeleteConfirmModal(card: HTMLElement): void {
    card.innerHTML = `
      <div class="modal-header" style="border-bottom-color:rgba(244,63,94,0.35)">
        <div class="modal-title" style="color:#fda4af">⚠️ Confirm Delete Save Data</div>
        <button class="close-btn" id="m-close">✕</button>
      </div>
      <div class="modal-body" style="text-align:center">
        <p style="font-size:15px;line-height:1.6;margin-bottom:20px;color:#e2e8f0">
          Are you sure you want to <strong>permanently delete</strong> all your FISH EVOLUTION 2 progress?
          <br/><span class="muted">This will erase your Level, Coins, Pets, Equipment, Talents, Rebirths, and Codex. This action cannot be undone.</span>
        </p>
        <div style="display:flex;gap:12px;justify-content:center">
          <button class="btn btn-ghost" id="btn-cancel-del">Cancel</button>
          <button class="btn btn-danger" id="btn-confirm-del">🗑️ Yes, Delete All Data</button>
        </div>
      </div>
    `;

    card.querySelector('#m-close')?.addEventListener('click', () => this.closeModal());
    card.querySelector('#btn-cancel-del')?.addEventListener('click', () => this.closeModal());
    card.querySelector('#btn-confirm-del')?.addEventListener('click', () => {
      const fresh = this.engine.saveManager.deleteSave();
      this.engine.replaceState(fresh);
      this.lastHatchResults = [];
      this.lastChestResults = [];
      this.closeModal();
      if (this.deleteReturnToTitle) {
        this.onTitleScreen = true;
        this.engine.setTitleScreenMode(true);
      }
      this.render();
      this.showToast('All save data has been deleted.', 'danger');
    });
  }

  private buildOfflineModal(card: HTMLElement): void {
    const rew = this.offlineReward;
    if (!rew) {
      this.closeModal();
      return;
    }
    card.innerHTML = `
      <div class="modal-header">
        <div class="modal-title">🌊 Welcome Back!</div>
        <button class="close-btn" id="m-close">✕</button>
      </div>
      <div class="modal-body" style="text-align:center">
        <p class="muted" style="margin-bottom:14px">You were away for <strong>${formatDuration(rew.seconds)}</strong>. Your reef kept thriving!</p>
        <div class="card-item" style="margin-bottom:18px">
          <div style="font-size:20px;font-weight:800;color:#fbbf24">+${formatNumber(rew.coins)} Coins</div>
          <div style="font-size:18px;font-weight:800;color:#38bdf8">+${formatNumber(rew.xp)} XP</div>
        </div>
        <button class="btn btn-gold" id="btn-claim-offline">Collect Offline Earnings</button>
      </div>
    `;
    const claim = () => {
      this.engine.state.coins += rew.coins;
      this.engine.grantXp(rew.xp);
      this.engine.saveManager.save(this.engine.state);
      this.offlineReward = null;
      this.engine.audio.playChime('coin');
      this.closeModal();
    };
    card.querySelector('#m-close')?.addEventListener('click', claim);
    card.querySelector('#btn-claim-offline')?.addEventListener('click', claim);
  }
}
