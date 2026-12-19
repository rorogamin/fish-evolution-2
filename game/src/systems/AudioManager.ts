export class AudioManager {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private buffers: Map<string, AudioBuffer> = new Map();
  private musicSource: AudioBufferSourceNode | null = null;
  private musicLoaded = false;
  private musicPlaying = false;
  private loadingPromise: Promise<void> | null = null;

  private musicVolume = 0.55;
  private sfxVolume = 0.75;
  private muted = false;
  private lastPlayTime: Map<string, number> = new Map();

  private readonly files: Record<string, string> = {
    music: './audio/music.wav',
    attack: './audio/attack.wav',
    hit: './audio/player-gets-hit-or-enemy-gets-hit.wav',
    death: './audio/enemy-or-player-death.wav',
  };

  public init(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.loadingPromise) {
      this.loadingPromise = this.preloadAll();
    }
  }

  private async preloadAll(): Promise<void> {
    if (!this.ctx) return;
    await Promise.all(
      Object.entries(this.files).map(async ([key, url]) => {
        try {
          const resp = await fetch(url);
          if (!resp.ok) return;
          const arr = await resp.arrayBuffer();
          if (!this.ctx) return;
          const decoded = await this.ctx.decodeAudioData(arr);
          this.buffers.set(key, decoded);
          if (key === 'music') {
            this.musicLoaded = true;
            if (!this.musicPlaying) {
              this.startMusic();
            }
          }
        } catch {
          // Ignore decode/fetch errors in headless environments
        }
      })
    );
  }

  public startMusic(): void {
    this.init();
    if (!this.ctx || !this.musicGain || !this.musicLoaded || this.musicPlaying) return;
    const buf = this.buffers.get('music');
    if (!buf) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(this.musicGain);
    src.start(0);
    this.musicSource = src;
    this.musicPlaying = true;
  }

  public setVolumes(music: number, sfx: number, muted: boolean): void {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    this.muted = muted;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(this.muted ? 0 : this.musicVolume * 0.65, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume, now, 0.02);
  }

  private playBuffer(key: string, minGapMs = 55, pitchJitter = 0.08, volumeScale = 1.0): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const nowMs = performance.now();
    const last = this.lastPlayTime.get(key) ?? 0;
    if (nowMs - last < minGapMs) return;
    this.lastPlayTime.set(key, nowMs);

    const buf = this.buffers.get(key);
    if (!buf) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * pitchJitter;

    const gain = this.ctx.createGain();
    gain.gain.value = volumeScale;
    src.connect(gain);
    gain.connect(this.sfxGain);
    src.start(0);
  }

  public playAttack(): void {
    this.playBuffer('attack', 65, 0.1, 0.9);
  }

  public playHit(): void {
    this.playBuffer('hit', 55, 0.12, 0.85);
  }

  public playDeath(): void {
    this.playBuffer('death', 110, 0.06, 0.9);
  }

  // Synthesized UI & milestone stingers complementing the 4 base WAVs
  public playChime(type: 'evolve' | 'rebirth' | 'hatch' | 'chest' | 'click' | 'ability' | 'coin'): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;

    const playTone = (freq: number, startOffset: number, dur: number, vol = 0.16, wave: OscillatorType = 'sine') => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      g.gain.setValueAtTime(0.0001, now + startOffset);
      g.gain.exponentialRampToValueAtTime(vol, now + startOffset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.02);
    };

    if (type === 'click') {
      playTone(680, 0, 0.06, 0.09, 'triangle');
    } else if (type === 'coin') {
      playTone(987, 0, 0.07, 0.08, 'sine');
      playTone(1318, 0.04, 0.1, 0.08, 'sine');
    } else if (type === 'ability') {
      playTone(420, 0, 0.12, 0.15, 'sawtooth');
      playTone(640, 0.05, 0.18, 0.12, 'triangle');
    } else if (type === 'evolve') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, i * 0.07, 0.28, 0.16, 'triangle'));
    } else if (type === 'rebirth') {
      [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => playTone(f, i * 0.08, 0.45, 0.18, 'sine'));
    } else if (type === 'hatch') {
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => playTone(f, i * 0.06, 0.24, 0.14, 'sine'));
    } else if (type === 'chest') {
      [440, 554.37, 659.25, 880].forEach((f, i) => playTone(f, i * 0.07, 0.3, 0.15, 'triangle'));
    }
  }
}
