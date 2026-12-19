import * as THREE from 'three';
import { AreaDef, CreatureArchetype, FoodArchetype } from '../types';

export interface AnimatedCreatureRig {
  group: THREE.Group;
  tail?: THREE.Object3D;
  leftFin?: THREE.Object3D;
  rightFin?: THREE.Object3D;
  extras: THREE.Object3D[];
  bodyMaterials: THREE.MeshStandardMaterial[];
}

export interface PodiumRig {
  group: THREE.Group;
  ring1: THREE.Object3D;
  ring2: THREE.Object3D;
  crystal: THREE.Object3D;
  beam: THREE.Mesh;
}

export interface GateRig {
  group: THREE.Group;
  portalMesh: THREE.Mesh;
  portalMat: THREE.MeshBasicMaterial;
  labelSprite: THREE.Sprite;
  unlocked: boolean;
}

export interface EnvironmentRig {
  group: THREE.Group;
  seabedMat: THREE.MeshStandardMaterial;
  causticTexture: THREE.CanvasTexture;
  godRays: THREE.Mesh[];
  swayingProps: Array<{ obj: THREE.Object3D; phase: number; speed: number }>;
  bubbles: THREE.Points;
  platforms: Array<{ x: number; z: number; radius: number; y: number }>;
}

// Shared procedural textures cached for performance
let cachedScaleTex: THREE.CanvasTexture | null = null;

function getScaleTexture(): THREE.CanvasTexture {
  if (cachedScaleTex) return cachedScaleTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 128; y += 16) {
    for (let x = 0; x < 128; x += 16) {
      const ox = (y / 16) % 2 === 0 ? 0 : 8;
      ctx.beginPath();
      ctx.arc(x + ox, y, 8, 0, Math.PI, false);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedScaleTex = tex;
  return tex;
}

export function createCausticTexture(tintHex: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const col = new THREE.Color(tintHex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);

  ctx.fillStyle = `rgb(${Math.round(r * 0.55)}, ${Math.round(g * 0.55)}, ${Math.round(b * 0.55)})`;
  ctx.fillRect(0, 0, 256, 256);

  // Soft organic caustic web cells
  for (let i = 0; i < 42; i++) {
    const x = (i * 67) % 256;
    const y = (i * 97) % 256;
    const rad = 18 + (i % 5) * 10;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(0, `rgba(${Math.min(255, r + 90)}, ${Math.min(255, g + 90)}, ${Math.min(255, b + 90)}, 0.42)`);
    grad.addColorStop(0.65, `rgba(${r}, ${g}, ${b}, 0.14)`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = `rgba(${Math.min(255, r + 120)}, ${Math.min(255, g + 120)}, ${Math.min(255, b + 120)}, 0.25)`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.ellipse((i * 53) % 256, (i * 89) % 256, 26, 14, i * 0.7, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

export function createTextSprite(
  title: string,
  subtitle = '',
  bgColor = 'rgba(7, 20, 38, 0.82)',
  borderColor = '#38bdf8'
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 5;

  const rx = 18;
  ctx.beginPath();
  ctx.roundRect(12, 12, 488, 104, rx);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Outfit, Inter, sans-serif';
  ctx.fillText(title, 256, subtitle ? 58 : 74);

  if (subtitle) {
    ctx.fillStyle = borderColor;
    ctx.font = '600 24px Inter, sans-serif';
    ctx.fillText(subtitle, 256, 95);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(7.5, 1.9, 1);
  return sprite;
}

export function updateEntityHealthBarSprite(
  sprite: THREE.Sprite,
  name: string,
  hp: number,
  maxHp: number,
  isBoss: boolean,
  isFood: boolean
): void {
  const mat = sprite.material as THREE.SpriteMaterial;
  let canvas = mat.map?.image as HTMLCanvasElement | undefined;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 76;
    mat.map = new THREE.CanvasTexture(canvas);
  }
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 320, 76);

  ctx.fillStyle = 'rgba(5, 15, 30, 0.78)';
  ctx.beginPath();
  ctx.roundRect(6, 4, 308, 68, 12);
  ctx.fill();

  ctx.strokeStyle = isBoss ? '#fbbf24' : isFood ? '#34d399' : '#f43f5e';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = isBoss ? '#fde047' : '#f8fafc';
  ctx.font = 'bold 21px Outfit, sans-serif';
  ctx.fillText(name, 160, 30);

  // HP Bar track
  const barX = 24;
  const barY = 42;
  const barW = 272;
  const barH = 18;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 6);
  ctx.fill();

  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  ctx.fillStyle = isBoss ? '#f59e0b' : isFood ? '#10b981' : '#ef4444';
  if (ratio > 0) {
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(8, barW * ratio), barH, 6);
    ctx.fill();
  }

  if (mat.map) mat.map.needsUpdate = true;
}

export function createHealthBarSprite(): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 76;
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.8, 1.15, 1);
  return sprite;
}

function addEyes(group: THREE.Group, x: number, y: number, z: number, size = 0.14, glowColor?: number): void {
  const eyeMat = new THREE.MeshStandardMaterial({
    color: glowColor ?? 0xffffff,
    emissive: glowColor ?? 0x111111,
    emissiveIntensity: glowColor ? 0.8 : 0.1,
    roughness: 0.15,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.1 });
  const geo = new THREE.SphereGeometry(size, 10, 10);
  const pGeo = new THREE.SphereGeometry(size * 0.52, 8, 8);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(geo, eyeMat);
    eye.position.set(side * x, y, z);
    group.add(eye);
    if (!glowColor) {
      const pupil = new THREE.Mesh(pGeo, pupilMat);
      pupil.position.set(side * (x + size * 0.3), y, z + size * 0.65);
      group.add(pupil);
    }
  }
}

export function createCreatureMesh(
  archetype: CreatureArchetype,
  primaryColor: number,
  secondaryColor: number,
  accentColor: number,
  scale = 1,
  isBoss = false
): AnimatedCreatureRig {
  const group = new THREE.Group();
  const extras: THREE.Object3D[] = [];
  const scaleTex = getScaleTexture();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    map: scaleTex,
    roughness: 0.32,
    metalness: archetype === 'cosmic' || isBoss ? 0.35 : 0.12,
    emissive: archetype === 'cosmic' || archetype === 'angler' ? accentColor : primaryColor,
    emissiveIntensity: archetype === 'cosmic' ? 0.35 : 0.08,
  });
  const secMat = new THREE.MeshStandardMaterial({
    color: secondaryColor,
    roughness: 0.38,
    metalness: 0.1,
  });
  const accMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  const bodyMaterials = [bodyMat, secMat, accMat];
  let tail: THREE.Object3D | undefined;
  let leftFin: THREE.Object3D | undefined;
  let rightFin: THREE.Object3D | undefined;

  // Forward direction is +Z
  if (archetype === 'turtle') {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), bodyMat);
    shell.scale.set(1.0, 0.52, 1.2);
    group.add(shell);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.12, 8, 18), secMat);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1, 1.15, 1);
    group.add(rim);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), secMat);
    head.position.set(0, 0.08, 1.18);
    group.add(head);
    addEyes(group, 0.22, 0.18, 1.38, 0.1);

    const flipperGeo = new THREE.BoxGeometry(0.95, 0.12, 0.42);
    leftFin = new THREE.Mesh(flipperGeo, secMat);
    leftFin.position.set(-0.95, -0.05, 0.45);
    leftFin.rotation.y = 0.35;
    group.add(leftFin);

    rightFin = new THREE.Mesh(flipperGeo, secMat);
    rightFin.position.set(0.95, -0.05, 0.45);
    rightFin.rotation.y = -0.35;
    group.add(rightFin);

    tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 8), secMat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.set(0, -0.08, -1.15);
    group.add(tail);
  } else if (archetype === 'puffer') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), bodyMat);
    group.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), secMat);
    belly.position.set(0, -0.28, 0.1);
    group.add(belly);

    // Spikes
    const spikeGeo = new THREE.ConeGeometry(0.1, 0.35, 6);
    for (let i = 0; i < 18; i++) {
      const phi = Math.acos(-1 + (2 * i) / 18);
      const theta = Math.sqrt(18 * Math.PI) * phi;
      const spike = new THREE.Mesh(spikeGeo, accMat);
      const dir = new THREE.Vector3(
        Math.cos(theta) * Math.sin(phi),
        Math.sin(theta) * Math.sin(phi),
        Math.cos(phi)
      );
      spike.position.copy(dir).multiplyScalar(0.98);
      spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      group.add(spike);
    }
    addEyes(group, 0.44, 0.25, 0.78, 0.15);

    const finGeo = new THREE.ConeGeometry(0.28, 0.5, 5);
    leftFin = new THREE.Mesh(finGeo, secMat);
    leftFin.position.set(-0.95, 0, 0.1);
    leftFin.rotation.z = Math.PI / 2;
    group.add(leftFin);
    rightFin = new THREE.Mesh(finGeo, secMat);
    rightFin.position.set(0.95, 0, 0.1);
    rightFin.rotation.z = -Math.PI / 2;
    group.add(rightFin);

    tail = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.65, 5), accMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(0, 0, -1.1);
    group.add(tail);
  } else if (archetype === 'crab') {
    const carapace = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), bodyMat);
    carapace.scale.set(1.3, 0.55, 0.95);
    group.add(carapace);

    // Claws
    const clawGeo = new THREE.SphereGeometry(0.38, 10, 10);
    leftFin = new THREE.Mesh(clawGeo, accMat);
    leftFin.scale.set(0.85, 0.7, 1.45);
    leftFin.position.set(-1.1, 0.12, 0.95);
    group.add(leftFin);

    rightFin = new THREE.Mesh(clawGeo, accMat);
    rightFin.scale.set(0.85, 0.7, 1.45);
    rightFin.position.set(1.1, 0.12, 0.95);
    group.add(rightFin);

    // Legs
    const legGeo = new THREE.CylinderGeometry(0.08, 0.05, 0.95, 6);
    for (let i = 0; i < 3; i++) {
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, secMat);
        leg.position.set(side * 1.1, -0.25, -0.45 + i * 0.42);
        leg.rotation.z = side * 0.95;
        group.add(leg);
        extras.push(leg);
      }
    }
    addEyes(group, 0.35, 0.42, 0.78, 0.12);
  } else if (archetype === 'octopus') {
    const mantle = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 14), bodyMat);
    mantle.scale.set(0.95, 1.15, 1.05);
    mantle.position.y = 0.35;
    group.add(mantle);
    addEyes(group, 0.42, 0.18, 0.76, 0.16, accentColor);

    const tentGeo = new THREE.ConeGeometry(0.16, 1.5, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const t = new THREE.Mesh(tentGeo, i % 2 === 0 ? bodyMat : secMat);
      t.position.set(Math.cos(a) * 0.55, -0.55, Math.sin(a) * 0.55 - 0.15);
      t.rotation.x = Math.PI + 0.35;
      t.rotation.z = Math.cos(a) * 0.35;
      group.add(t);
      extras.push(t);
    }
  } else if (archetype === 'shark' || archetype === 'whale' || archetype === 'dolphin') {
    const isWhale = archetype === 'whale';
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.82, 18, 14), bodyMat);
    body.scale.set(isWhale ? 1.1 : 0.78, isWhale ? 0.95 : 0.76, 2.25);
    group.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.72, 14, 10), secMat);
    belly.scale.set(isWhale ? 0.95 : 0.68, 0.5, 1.9);
    belly.position.set(0, -0.24, 0.1);
    group.add(belly);

    // Tall dorsal fin
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 4), bodyMat);
    dorsal.position.set(0, 0.85, -0.1);
    dorsal.rotation.x = -0.35;
    dorsal.scale.set(0.35, 1, 1.2);
    group.add(dorsal);

    // Pectoral fins
    const finGeo = new THREE.ConeGeometry(0.34, 1.1, 4);
    leftFin = new THREE.Mesh(finGeo, bodyMat);
    leftFin.position.set(-0.85, -0.18, 0.3);
    leftFin.rotation.z = 1.2;
    leftFin.rotation.x = -0.3;
    leftFin.scale.set(0.3, 1, 1);
    group.add(leftFin);

    rightFin = new THREE.Mesh(finGeo, bodyMat);
    rightFin.position.set(0.85, -0.18, 0.3);
    rightFin.rotation.z = -1.2;
    rightFin.rotation.x = -0.3;
    rightFin.scale.set(0.3, 1, 1);
    group.add(rightFin);

    // Crescent tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -1.75);
    const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.15, 4), accMat);
    tailFin.rotation.x = Math.PI / 2;
    tailFin.scale.set(0.22, 1, 1.35);
    tailFin.position.z = -0.45;
    tailPivot.add(tailFin);
    group.add(tailPivot);
    tail = tailPivot;

    addEyes(group, 0.48, 0.18, 1.18, 0.13);
  } else if (archetype === 'eel' || archetype === 'dragon' || archetype === 'leviathan') {
    const segCount = archetype === 'eel' ? 5 : 6;
    for (let i = 0; i < segCount; i++) {
      const r = 0.56 * (1 - i * 0.11);
      const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), i % 2 === 0 ? bodyMat : secMat);
      seg.scale.set(0.9, 0.9, 1.45);
      seg.position.set(0, 0, 1.2 - i * 0.72);
      group.add(seg);
      if (i >= 2) extras.push(seg);
    }
    // Dragon / Leviathan horns & glowing crest
    if (archetype !== 'eel') {
      const hornGeo = new THREE.ConeGeometry(0.14, 0.85, 6);
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(hornGeo, accMat);
        horn.position.set(side * 0.36, 0.58, 1.25);
        horn.rotation.x = -0.6;
        horn.rotation.z = side * 0.35;
        group.add(horn);
      }
      const finGeo = new THREE.BoxGeometry(1.5, 0.1, 0.7);
      leftFin = new THREE.Mesh(finGeo, accMat);
      leftFin.position.set(-0.95, 0.05, 0.6);
      group.add(leftFin);
      rightFin = new THREE.Mesh(finGeo, accMat);
      rightFin.position.set(0.95, 0.05, 0.6);
      group.add(rightFin);
    }
    addEyes(group, 0.35, 0.2, 1.62, 0.14, accentColor);
    tail = extras[extras.length - 1];
  } else if (archetype === 'crocodile') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.62, 2.3), bodyMat);
    group.add(body);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 1.25), bodyMat);
    snout.position.set(0, -0.05, 1.6);
    group.add(snout);
    const ridgeGeo = new THREE.ConeGeometry(0.14, 0.3, 4);
    for (let i = 0; i < 5; i++) {
      const ridge = new THREE.Mesh(ridgeGeo, accMat);
      ridge.position.set(0, 0.42, 0.8 - i * 0.45);
      group.add(ridge);
    }
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -1.15);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 6), secMat);
    tailMesh.rotation.x = -Math.PI / 2;
    tailMesh.position.z = -0.9;
    tailPivot.add(tailMesh);
    group.add(tailPivot);
    tail = tailPivot;
    addEyes(group, 0.32, 0.28, 1.15, 0.12, 0xfacc15);
  } else if (archetype === 'angler') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 14), bodyMat);
    body.scale.set(0.92, 0.88, 1.18);
    group.add(body);
    // Glowing lure stalk
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.1, 6), secMat);
    stalk.position.set(0, 0.9, 0.65);
    stalk.rotation.x = 0.65;
    group.add(stalk);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      new THREE.MeshBasicMaterial({ color: accentColor })
    );
    bulb.position.set(0, 1.15, 1.28);
    group.add(bulb);
    extras.push(bulb);
    addEyes(group, 0.48, 0.32, 0.82, 0.14, accentColor);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -1.05);
    const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 4), secMat);
    tailFin.rotation.x = Math.PI / 2;
    tailFin.scale.set(0.2, 1, 1.2);
    tailFin.position.z = -0.4;
    tailPivot.add(tailFin);
    group.add(tailPivot);
    tail = tailPivot;
  } else if (archetype === 'cosmic') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 2), bodyMat);
    core.scale.set(1.0, 0.85, 1.65);
    group.add(core);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.08, 10, 32),
      new THREE.MeshBasicMaterial({ color: accentColor })
    );
    halo.rotation.x = Math.PI / 2.4;
    group.add(halo);
    extras.push(halo);

    const wingGeo = new THREE.ConeGeometry(0.65, 2.2, 4);
    leftFin = new THREE.Mesh(wingGeo, accMat);
    leftFin.position.set(-1.35, 0.1, 0.1);
    leftFin.rotation.z = 1.35;
    leftFin.scale.set(0.2, 1, 1.2);
    group.add(leftFin);

    rightFin = new THREE.Mesh(wingGeo, accMat);
    rightFin.position.set(1.35, 0.1, 0.1);
    rightFin.rotation.z = -1.35;
    rightFin.scale.set(0.2, 1, 1.2);
    group.add(rightFin);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -1.4);
    const tFin = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 5), secMat);
    tFin.rotation.x = Math.PI / 2;
    tFin.scale.set(0.25, 1, 1.3);
    tFin.position.z = -0.5;
    tailPivot.add(tFin);
    group.add(tailPivot);
    tail = tailPivot;
    addEyes(group, 0.44, 0.24, 1.12, 0.16, 0xffffff);
  } else {
    // Classic detailed fish + swordfish / lionfish / square / sunfish / batfish / catfish variations
    const isSquare = archetype === 'square';
    const isFlat = archetype === 'sunfish' || archetype === 'batfish';
    const bodyGeo = isSquare
      ? new THREE.BoxGeometry(1.1, 1.05, 1.45)
      : new THREE.SphereGeometry(0.78, 18, 14);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    if (!isSquare) {
      body.scale.set(isFlat ? 0.45 : 0.65, isFlat ? 1.35 : 0.92, isFlat ? 1.1 : 1.55);
    }
    group.add(body);

    // Decorative stripe band
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.11, 8, 20), secMat);
    stripe.scale.set(isFlat ? 0.55 : 0.78, isFlat ? 1.35 : 1.05, 1);
    stripe.position.z = 0.05;
    group.add(stripe);

    // Swordfish bill
    if (archetype === 'swordfish') {
      const bill = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.65, 8), secMat);
      bill.rotation.x = Math.PI / 2;
      bill.position.set(0, 0.06, 1.8);
      group.add(bill);
    }
    // Catfish whiskers
    if (archetype === 'catfish') {
      const wGeo = new THREE.CylinderGeometry(0.03, 0.02, 0.85, 6);
      for (const side of [-1, 1]) {
        const w = new THREE.Mesh(wGeo, accMat);
        w.position.set(side * 0.42, -0.1, 1.1);
        w.rotation.z = side * 1.1;
        group.add(w);
      }
    }
    // Lionfish spines
    if (archetype === 'lionfish') {
      const spGeo = new THREE.ConeGeometry(0.07, 1.15, 5);
      for (let i = 0; i < 6; i++) {
        const sp = new THREE.Mesh(spGeo, accMat);
        sp.position.set(0, 0.92, 0.5 - i * 0.24);
        sp.rotation.x = -0.25 - i * 0.08;
        group.add(sp);
      }
    }

    // Dorsal fin
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 4), accMat);
    dorsal.position.set(0, isFlat ? 1.15 : 0.78, -0.05);
    dorsal.rotation.x = -0.45;
    dorsal.scale.set(0.26, 1, 1.3);
    group.add(dorsal);

    // Side fins
    const finGeo = new THREE.ConeGeometry(0.26, 0.72, 4);
    leftFin = new THREE.Mesh(finGeo, secMat);
    leftFin.position.set(isFlat ? -0.42 : -0.58, -0.08, 0.25);
    leftFin.rotation.z = 1.2;
    leftFin.scale.set(0.22, 1, 1);
    group.add(leftFin);

    rightFin = new THREE.Mesh(finGeo, secMat);
    rightFin.position.set(isFlat ? 0.42 : 0.58, -0.08, 0.25);
    rightFin.rotation.z = -1.2;
    rightFin.scale.set(0.22, 1, 1);
    group.add(rightFin);

    // Articulated Tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -1.1);
    const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.92, 4), accMat);
    tailFin.rotation.x = Math.PI / 2;
    tailFin.scale.set(0.18, 1, 1.3);
    tailFin.position.z = -0.42;
    tailPivot.add(tailFin);
    group.add(tailPivot);
    tail = tailPivot;

    addEyes(group, isFlat ? 0.32 : 0.42, 0.22, 0.85, 0.14);
  }

  // Boss Crown & Aura Ring
  if (isBoss) {
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.09, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.7, metalness: 0.8, roughness: 0.2 })
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 1.25, 0.2);
    group.add(crown);
    extras.push(crown);

    const aura = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 1.55, 32),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = -0.9;
    group.add(aura);
    extras.push(aura);
  }

  group.scale.setScalar(scale);
  return { group, tail, leftFin, rightFin, extras, bodyMaterials };
}

export function createFoodMesh(
  archetype: FoodArchetype,
  primaryColor: number,
  secondaryColor: number,
  accentColor: number,
  scale = 1
): AnimatedCreatureRig {
  const group = new THREE.Group();
  const extras: THREE.Object3D[] = [];
  const mat1 = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: 0.4,
    metalness: 0.1,
    emissive: primaryColor,
    emissiveIntensity: 0.16,
  });
  const mat2 = new THREE.MeshStandardMaterial({
    color: secondaryColor,
    roughness: 0.35,
    emissive: accentColor,
    emissiveIntensity: 0.22,
  });

  if (archetype === 'jellyfish') {
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({
        color: primaryColor,
        emissive: accentColor,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.82,
        roughness: 0.15,
      })
    );
    group.add(bell);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 1.35, 6), mat2);
      t.position.set(Math.cos(a) * 0.42, -0.68, Math.sin(a) * 0.42);
      group.add(t);
      extras.push(t);
    }
  } else if (archetype === 'seashell' || archetype === 'thermal_clam') {
    const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10), mat1);
    bottom.scale.set(1.2, 0.32, 1.0);
    group.add(bottom);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10), mat1);
    top.scale.set(1.2, 0.32, 1.0);
    top.position.set(0, 0.35, -0.2);
    top.rotation.x = -0.45;
    group.add(top);
    const pearl = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: accentColor, emissiveIntensity: 0.7, roughness: 0.1 })
    );
    pearl.position.set(0, 0.25, 0.05);
    group.add(pearl);
    extras.push(pearl);
  } else if (archetype === 'seagrass') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 2.2 + (i % 3) * 0.4, 5), i % 2 === 0 ? mat1 : mat2);
      blade.position.set(Math.cos(a) * 0.38, 0.9, Math.sin(a) * 0.38);
      blade.rotation.z = Math.cos(a) * 0.22;
      group.add(blade);
      extras.push(blade);
    }
  } else if (archetype === 'crystal' || archetype === 'star_bloom' || archetype === 'void_pearl') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), i === 0 ? mat2 : mat1);
      shard.scale.set(0.65, 1.9, 0.65);
      shard.position.set(Math.cos(a) * 0.38, 0.55, Math.sin(a) * 0.38);
      shard.rotation.z = Math.cos(a) * 0.35;
      group.add(shard);
      extras.push(shard);
    }
  } else if (archetype === 'isopod' || archetype === 'seadevil') {
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.55 - Math.abs(i - 2) * 0.08, 12, 10), i % 2 === 0 ? mat1 : mat2);
      seg.scale.set(1.2, 0.65, 0.85);
      seg.position.z = (i - 2) * 0.42;
      group.add(seg);
    }
    addEyes(group, 0.28, 0.2, 1.05, 0.1, accentColor);
  } else {
    // Rich branching coral cluster (Pink / Blue / Branchy / Flat / Orange / Kelp Orb)
    const count = archetype === 'coral_flat' ? 4 : 6;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      if (archetype === 'coral_flat') {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.75 - i * 0.1, 0.4, 0.18, 12), i % 2 === 0 ? mat1 : mat2);
        disc.position.set(Math.cos(a) * 0.35, 0.25 + i * 0.32, Math.sin(a) * 0.35);
        group.add(disc);
      } else {
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 1.4 + (i % 3) * 0.35, 8), i % 2 === 0 ? mat1 : mat2);
        branch.position.set(Math.cos(a) * 0.42, 0.65, Math.sin(a) * 0.42);
        branch.rotation.z = Math.cos(a) * 0.32;
        branch.rotation.x = Math.sin(a) * 0.32;
        group.add(branch);

        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat2);
        tip.position.set(Math.cos(a) * 0.65, 1.3 + (i % 3) * 0.22, Math.sin(a) * 0.65);
        group.add(tip);
      }
    }
  }

  group.scale.setScalar(scale);
  return { group, extras, bodyMaterials: [mat1, mat2] };
}

export function createRebirthPodium(): PodiumRig {
  const group = new THREE.Group();

  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.18 });
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x22d3ee, emissiveIntensity: 0.9, roughness: 0.1, metalness: 0.3 });

  // Tiered pedestal base
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.2, 0.7, 24), marbleMat);
  step1.position.y = 0.35;
  group.add(step1);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.9, 0.65, 24), marbleMat);
  step2.position.y = 1.02;
  group.add(step2);

  const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(3.65, 0.14, 10, 32), goldMat);
  goldTrim.rotation.x = Math.PI / 2;
  goldTrim.position.y = 1.32;
  group.add(goldTrim);

  // 4 Ornate Pillars
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 4.4, 12), marbleMat);
    pillar.position.set(Math.cos(a) * 3.1, 3.2, Math.sin(a) * 3.1);
    group.add(pillar);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 12), goldMat);
    orb.position.set(Math.cos(a) * 3.1, 5.6, Math.sin(a) * 3.1);
    group.add(orb);
  }

  // Floating Crystal Core
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), crystalMat);
  crystal.scale.set(0.8, 1.5, 0.8);
  crystal.position.y = 4.2;
  group.add(crystal);

  // Counter-rotating golden rune rings
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.1, 10, 36), goldMat);
  ring1.position.y = 4.2;
  group.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.08, 10, 36), crystalMat);
  ring2.position.y = 4.2;
  ring2.rotation.x = Math.PI / 3;
  group.add(ring2);

  // Vertical Beacon Light Beam
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 2.3, 28, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  beam.position.y = 14.5;
  group.add(beam);

  const label = createTextSprite('REBIRTH PODIUM', 'Swim close or press [E]', 'rgba(15, 23, 42, 0.88)', '#fbbf24');
  label.position.y = 7.8;
  group.add(label);

  return { group, ring1, ring2, crystal, beam };
}

export function createAreaGate(nextAreaName: string, reqLevel: number, unlocked: boolean): GateRig {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.15 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: unlocked ? 0x34d399 : 0xf43f5e,
    emissive: unlocked ? 0x10b981 : 0xe11d48,
    emissiveIntensity: 0.6,
  });

  const leftCol = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.1, 9, 12), stoneMat);
  leftCol.position.set(-4.5, 4.5, 0);
  group.add(leftCol);

  const rightCol = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.1, 9, 12), stoneMat);
  rightCol.position.set(4.5, 4.5, 0);
  group.add(rightCol);

  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.78, 10, 24, Math.PI), stoneMat);
  arch.position.set(0, 9, 0);
  group.add(arch);

  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), accentMat);
  keystone.position.set(0, 13.6, 0);
  group.add(keystone);

  const portalMat = new THREE.MeshBasicMaterial({
    color: unlocked ? 0x22d3ee : 0xf43f5e,
    transparent: true,
    opacity: unlocked ? 0.34 : 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const portalMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 9.5), portalMat);
  portalMesh.position.set(0, 5, 0);
  group.add(portalMesh);

  const labelSprite = createTextSprite(
    `GATE: ${nextAreaName}`,
    unlocked ? 'UNLOCKED — Swim through!' : `Requires LV ${reqLevel}`,
    'rgba(7, 18, 36, 0.88)',
    unlocked ? '#34d399' : '#f43f5e'
  );
  labelSprite.position.set(0, 15.6, 0);
  group.add(labelSprite);

  return { group, portalMesh, portalMat, labelSprite, unlocked };
}

export function createInteractivePedestal(
  kind: 'egg' | 'chest',
  title: string,
  subtitle: string,
  color: number
): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.5, 0.8, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.3 })
  );
  base.position.y = 0.4;
  group.add(base);

  if (kind === 'egg') {
    const egg = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 18, 16),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.2 })
    );
    egg.scale.set(0.88, 1.28, 0.88);
    egg.position.y = 2.25;
    group.add(egg);
  } else {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.45, 1.5),
      new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.45 })
    );
    box.position.y = 1.55;
    group.add(box);
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.25, 1.6),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.4, metalness: 0.8, roughness: 0.2 })
    );
    band.position.y = 1.65;
    group.add(band);
  }

  const label = createTextSprite(title, subtitle, 'rgba(7, 18, 36, 0.86)', kind === 'egg' ? '#38bdf8' : '#fbbf24');
  label.position.y = 4.9;
  group.add(label);
  return group;
}

export function buildAreaEnvironment(area: AreaDef, highQuality: boolean): EnvironmentRig {
  const group = new THREE.Group();
  const radius = area.arenaRadius;
  const platforms: Array<{ x: number; z: number; radius: number; y: number }> = [];

  // 1. Sculpted Seabed with Caustic Texture
  const causticTexture = createCausticTexture(area.causticTint);
  const segs = highQuality ? 64 : 32;
  const bedGeo = new THREE.PlaneGeometry(radius * 2.8, radius * 2.8, segs, segs);
  bedGeo.rotateX(-Math.PI / 2);
  const pos = bedGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const d = Math.hypot(x, z);
    const wave = Math.sin(x * 0.08) * Math.cos(z * 0.08) * 1.15;
    const rimLift = d > radius * 0.92 ? Math.pow((d - radius * 0.92) * 0.35, 1.45) : 0;
    pos.setY(i, wave + rimLift);
  }
  bedGeo.computeVertexNormals();

  const seabedMat = new THREE.MeshStandardMaterial({
    color: area.seabedColor,
    map: causticTexture,
    roughness: 0.82,
    metalness: 0.06,
  });
  const seabed = new THREE.Mesh(bedGeo, seabedMat);
  seabed.receiveShadow = true;
  group.add(seabed);

  // 2. Water Surface Shimmer Overhead
  const waterSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 3.2, radius * 3.2),
    new THREE.MeshBasicMaterial({
      color: area.causticTint,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
    })
  );
  waterSurface.rotation.x = Math.PI / 2;
  waterSurface.position.y = 32;
  group.add(waterSurface);

  // 3. Volumetric God-Ray Shafts
  const godRays: THREE.Mesh[] = [];
  const rayCount = highQuality ? 10 : 5;
  const rayMat = new THREE.MeshBasicMaterial({
    color: area.sunColor,
    transparent: true,
    opacity: 0.065,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (let i = 0; i < rayCount; i++) {
    const a = (i / rayCount) * Math.PI * 2 + 0.3;
    const r = radius * (0.2 + (i % 3) * 0.22);
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 5.2, 38, 12, 1, true), rayMat);
    ray.position.set(Math.cos(a) * r, 16, Math.sin(a) * r);
    ray.rotation.z = 0.12;
    ray.rotation.x = -0.08;
    group.add(ray);
    godRays.push(ray);
  }

  // 4. Perimeter Reef Rocks & Decorative Coral/Kelp Spires
  const rockMat = new THREE.MeshStandardMaterial({ color: area.seabedAccent, roughness: 0.9 });
  const kelpMat = new THREE.MeshStandardMaterial({ color: area.ambientLight, roughness: 0.55, emissive: area.ambientLight, emissiveIntensity: 0.12 });
  const swayingProps: Array<{ obj: THREE.Object3D; phase: number; speed: number }> = [];

  const rockCount = highQuality ? 28 : 16;
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2;
    const dist = radius + 4 + (i % 3) * 3;
    const h = 5 + (i % 5) * 2.8;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2 + (i % 3), 0), rockMat);
    rock.scale.set(1.2, h / 3.5, 1.2);
    rock.position.set(Math.cos(a) * dist, h * 0.4, Math.sin(a) * dist);
    rock.rotation.y = i * 1.1;
    group.add(rock);
  }

  // Swaying underwater kelp fronds
  const kelpCount = highQuality ? 26 : 12;
  for (let i = 0; i < kelpCount; i++) {
    const a = (i / kelpCount) * Math.PI * 2 + 0.15;
    const dist = radius * (0.55 + (i % 4) * 0.11);
    const h = 6 + (i % 4) * 2.6;
    const kelp = new THREE.Mesh(new THREE.ConeGeometry(0.45, h, 5), kelpMat);
    kelp.position.set(Math.cos(a) * dist, h * 0.45, Math.sin(a) * dist);
    group.add(kelp);
    swayingProps.push({ obj: kelp, phase: i * 0.9, speed: 1.4 + (i % 3) * 0.35 });
  }

  // 5. Verticality / Terraced Stepping-Stone Platforms for Area 3+
  if (area.hasVerticality) {
    const platMat = new THREE.MeshStandardMaterial({
      color: area.seabedAccent,
      emissive: area.causticTint,
      emissiveIntensity: 0.12,
      roughness: 0.7,
    });
    const platCount = 5;
    for (let i = 0; i < platCount; i++) {
      const a = (i / platCount) * Math.PI * 2 + 0.5;
      const dist = radius * 0.48;
      const pRad = 7.5 + (i % 2) * 2.5;
      const py = 3.5 + (i % 3) * 2.8;
      const plat = new THREE.Mesh(new THREE.CylinderGeometry(pRad, pRad * 1.18, py, 14), platMat);
      const px = Math.cos(a) * dist;
      const pz = Math.sin(a) * dist;
      plat.position.set(px, py * 0.5, pz);
      group.add(plat);
      platforms.push({ x: px, z: pz, radius: pRad, y: py });
    }
  }

  // 6. Floating Underwater Bubbles & Plankton Particles
  const pCount = highQuality ? 360 : 140;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (Math.random() * 2 - 1) * radius * 1.25;
    pPos[i * 3 + 1] = 1 + Math.random() * 26;
    pPos[i * 3 + 2] = (Math.random() * 2 - 1) * radius * 1.25;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: area.causticTint,
    size: 0.38,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const bubbles = new THREE.Points(pGeo, pMat);
  group.add(bubbles);

  return { group, seabedMat, causticTexture, godRays, swayingProps, bubbles, platforms };
}
