import './styles/main.css';
import { GameEngine } from './engine/GameEngine';
import { AudioManager } from './systems/AudioManager';
import { SaveManager } from './systems/SaveManager';
import { UIManager } from './ui/UIManager';

const canvasContainer = document.getElementById('game-canvas-container')!;
const floatingTexts = document.getElementById('floating-texts')!;
const uiRoot = document.getElementById('ui-root')!;

const saveManager = new SaveManager();
const { state, offlineSeconds } = saveManager.load();

const audio = new AudioManager();
audio.setVolumes(state.settings.musicVolume, state.settings.sfxVolume, state.settings.muted);

const engine = new GameEngine(canvasContainer, floatingTexts, state, audio, saveManager);
new UIManager(uiRoot, engine, offlineSeconds);

// Expose debug handle for automated verification
(window as unknown as { __FISH_EVO_2__: GameEngine }).__FISH_EVO_2__ = engine;
