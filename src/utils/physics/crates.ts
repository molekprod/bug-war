import { SwarmType } from '../../types';
import { logUnitDamage } from './damageLogger';
import { gameAudio } from '../gameAudio';
import { damageWallCell } from './map';

export interface GameState {
  qrGrid?: { cols: number; rows: number; cellSize: number; grid: number[]; hp: number[] };
  enemies: any[];
  insects: any[];
  particles: any[];
  firePools: any[];
  shockwaves: any[];
  shakeIntensity?: number;
  combatLogs: any[];
  floatingTexts: any[];
  specialBlocksRemaining?: number;
  dnaPoints?: any[];
  queenHp: number;
  queenMaxHp: number;
}

export function spawnFloatingText(
  s: any,
  x: number,
  y: number,
  text: string,
  color: string,
  size: number
) {
  if (!s.floatingTexts) s.floatingTexts = [];
  s.floatingTexts.push({
    id: `float-${Date.now()}-${Math.random()}`,
    x,
    y,
    text,
    color,
    size,
    vy: -1.2,
    life: 0,
    maxLife: 60,
  });
}

/**
 * Detonates a TNT or Nitro box, performing radius damage to enemies/allies,
 * screenshake, custom particles, and recursive chain reaction to neighboring crates.
 */
export function triggerLabyrinthExplosion(
  s: any,
  x: number,
  y: number,
  radius: number,
  damage: number,
  isNitro: boolean,
  onQueenHp?: (hp: number, maxHp: number) => void
) {
  // 1. Play premium audio feedback
  gameAudio.playExplosion(isNitro ? 1.4 : 1.6);

  // 2. Add shockwave ring
  if (!s.shockwaves) s.shockwaves = [];
  s.shockwaves.push({
    x,
    y,
    radius: 0,
    maxRadius: radius,
    life: 0,
    maxLife: 28,
    color: isNitro ? '#10b981' : '#f97316',
  });

  // 3. Shake screens
  s.shakeIntensity = isNitro ? 25 : 30;

  // 4. Custom colors and effects
  const primaryColor = isNitro ? '#22c55e' : '#f97316';
  const secondaryColor = isNitro ? '#a7f3d0' : '#fef08a';

  // 5. Spawn blast debris/sparks
  const pCount = 35;
  for (let c = 0; c < pCount; c++) {
    const angle = (c / pCount) * Math.PI * 2;
    const speed = 2.0 + Math.random() * 6.5;
    s.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0,
      maxLife: 25 + Math.random() * 15,
      size: 3.0 + Math.random() * 4.5,
      color: Math.random() > 0.45 ? primaryColor : secondaryColor,
      alpha: 0.95,
    });
  }

  // 6. Damage enemies in the blast radius
  s.enemies.forEach((ene: any) => {
    const dx = ene.x - x;
    const dy = ene.y - y;
    const distSq = dx * dx + dy * dy;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 1;
      const factor = 1 - (dist / radius) * 0.35;
      const dmg = Math.round(damage * factor);
      ene.hp -= dmg;
      ene.flashTimer = 0.12;

      spawnFloatingText(s, ene.x, ene.y, `${dmg}💥`, primaryColor, 12);

      const force = (1 - dist / radius) * 45;
      ene.knockbackX = (ene.knockbackX ?? 0) + (dx / dist) * force;
      ene.knockbackY = (ene.knockbackY ?? 0) + (dy / dist) * force;

      // Status effects
      if (isNitro) {
        ene.acidTimer = 3.5; // Melt down!
      } else {
        ene.burnTimer = 4.0; // Fire burn!
      }
    }
  });

  // 7. Friendly Fire blast damage to friendly swarm insects (38% Friendly Fire ratio)
  s.insects.forEach((ins: any) => {
    const dx = ins.x - x;
    const dy = ins.y - y;
    const distSq = dx * dx + dy * dy;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 1;
      const factor = 1 - (dist / radius) * 0.35;
      const dmg = Math.round(damage * 0.38 * factor);

      if (ins.type === SwarmType.QUEEN) {
        s.queenHp -= dmg;
        ins.flashTimer = 0.25;
        if (onQueenHp) onQueenHp(s.queenHp, s.queenMaxHp);
        spawnFloatingText(s, ins.x, ins.y, `-${dmg} FF`, '#f43f5e', 14);
        logUnitDamage(s, SwarmType.QUEEN, dmg, 'FRIENDLY_FIRE_BOMB');
      } else {
        ins.hp -= dmg;
        ins.flashTimer = 0.25;
        spawnFloatingText(s, ins.x, ins.y, `-${dmg}`, '#ef4444', 10);
        logUnitDamage(s, ins.type, dmg, 'FRIENDLY_FIRE_BOMB');
      }

      ins.burnTimer = isNitro ? 2.0 : 3.0;

      const force = (1 - dist / radius) * 30;
      ins.knockbackX = (ins.knockbackX ?? 0) + (dx / dist) * force;
      ins.knockbackY = (ins.knockbackY ?? 0) + (dy / dist) * force;
    }
  });

  // 8. Blast open adjacent grid walls and trigger chain reactions!
  if (s.qrGrid) {
    const { cols, rows, cellSize, grid } = s.qrGrid;
    const cellC = Math.floor(x / cellSize);
    const cellR = Math.floor(y / cellSize);
    const cellRadius = Math.ceil((radius * 1.15) / cellSize);

    for (let r = cellR - cellRadius; r <= cellR + cellRadius; r++) {
      for (let c = cellC - cellRadius; c <= cellC + cellRadius; c++) {
        if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
        const idx = r * cols + c;
        const targetType = grid[idx];

        if (targetType === 1 || targetType === 4 || targetType === 5 || targetType === 6) {
          const cy = r * cellSize + cellSize / 2;
          const cx = c * cellSize + cellSize / 2;
          const distSq = (cx - x) ** 2 + (cy - y) ** 2;

          if (distSq < (radius * 1.18) ** 2) {
            if (targetType === 6) {
              // Nitro: immediate chain explosion
              grid[idx] = 0;
              triggerLabyrinthExplosion(s, cx, cy, radius, damage, true, onQueenHp);
            } else if (targetType === 5) {
              // TNT taking collateral blast: explodes instantly!
              grid[idx] = 0;
              if (s.tntFuses) {
                s.tntFuses = s.tntFuses.filter((f: any) => f.idx !== idx);
              }
              triggerLabyrinthExplosion(s, cx, cy, radius, damage, false, onQueenHp);
            } else {
              // normal wall or special ether block
              damageWallCell(s, idx, damage * 1.6, cx, cy);
            }
          }
        }
      }
    }
  }

  // 9. Render lingering fire / chemical hazard pool
  if (!s.firePools) s.firePools = [];
  if (isNitro) {
    s.firePools.push({
      id: `nitro-pool-${Date.now()}-${Math.random()}`,
      x,
      y,
      timer: 4.5,
      maxTimer: 4.5,
      radius: radius * 0.6,
      damage: damage * 0.25,
      color: '#10b981', // Toxic hazard color
    });
  } else {
    s.firePools.push({
      id: `tnt-pool-${Date.now()}-${Math.random()}`,
      x,
      y,
      timer: 4.0,
      maxTimer: 4.0,
      radius: radius * 0.6,
      damage: damage * 0.22,
      color: '#fb923c', // Volatile orange/yellow fire
    });
  }
}

/**
 * Activates a TNT (fuse) or Nitro (instant explosion) crate.
 */
export function triggerCrateActivation(
  s: any,
  idx: number,
  col: number,
  row: number,
  onQueenHp?: (hp: number, maxHp: number) => void
) {
  if (!s.qrGrid) return;
  const cellType = s.qrGrid.grid[idx];
  if (cellType !== 5 && cellType !== 6) return;

  const cx = col * s.qrGrid.cellSize + s.qrGrid.cellSize / 2;
  const cy = row * s.qrGrid.cellSize + s.qrGrid.cellSize / 2;

  if (cellType === 6) {
    // NITRO explodes immediately
    s.qrGrid.grid[idx] = 0;
    triggerLabyrinthExplosion(s, cx, cy, 175, 410, true, onQueenHp);

    const isFr = s.language === 'FR';
    s.combatLogs.push({
      text: isFr ? "💥 ALERTE : CAISSE DE NITRO ACTIONS ENCLENCHÉE IN EXPLO DU ME!" : "💥 HAZARD: NITRO CRATE TRIGGERED AND IMMEDIATELY BLOWN!",
      tint: '#10b981',
      timer: 140,
    });
  } else if (cellType === 5) {
    // TNT ticks down
    if (!s.tntFuses) s.tntFuses = [];
    const alreadyFused = s.tntFuses.some((f: any) => f.idx === idx);
    if (!alreadyFused) {
      s.tntFuses.push({
        idx,
        timer: 3.0,
        maxTimer: 3.0,
        x: cx,
        y: cy,
      });
      gameAudio.playBombPlaced();

      const isFr = s.language === 'FR';
      s.combatLogs.push({
        text: isFr ? "⏳ ATTENTION : CAISSE DE TNT FUSÉE ARMÉE (3s) !" : "⏳ WARNING: TNT FUSE INITIATED (3s ACTIVE) !",
        tint: '#f97316',
        timer: 130,
      });
    }
  }
}

/**
 * Checks if a circular entity is physically colliding with TNT or Nitro blocks.
 */
export function checkCrateContact(
  s: any,
  entity: { x: number; y: number },
  radius: number,
  onQueenHp?: (hp: number, maxHp: number) => void
) {
  if (!s.qrGrid) return;
  const { cols, rows, cellSize, grid } = s.qrGrid;
  const col = Math.floor(entity.x / cellSize);
  const row = Math.floor(entity.y / cellSize);

  for (let r = row - 1; r <= row + 1; r++) {
    for (let c = col - 1; c <= col + 1; c++) {
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      const idx = r * cols + c;
      const cellType = grid[idx];

      if (cellType === 5 || cellType === 6) {
        const cellLeft = c * cellSize;
        const cellRight = cellLeft + cellSize;
        const cellTop = r * cellSize;
        const cellBottom = cellTop + cellSize;

        const closestX = Math.max(cellLeft, Math.min(entity.x, cellRight));
        const closestY = Math.max(cellTop, Math.min(entity.y, cellBottom));

        const dx = entity.x - closestX;
        const dy = entity.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < (radius + 2) ** 2) {
          triggerCrateActivation(s, idx, c, r, onQueenHp);
        }
      }
    }
  }
}
