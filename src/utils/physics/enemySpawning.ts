/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  SwarmType,
  EnemyType,
  SWARM_PROFILES,
  Insect,
  Enemy,
  Projectile,
  Particle,
  DnaPoint,
  Upgrades,
  DifficultyType,
} from '../../types';
import { gameAudio } from '../gameAudio';
import { resolveWallCollisions, SpatialHashGrid } from './collisions';
import { logUnitDamage } from './damageLogger';
import { checkCrateContact, triggerCrateActivation } from './crates';

interface GameState {
  language?: 'FR' | 'EN';
  queenHp: number;
  queenMaxHp: number;
  insects: Insect[];
  enemies: Enemy[];
  projectiles: Projectile[];
  particles: Particle[];
  dnaPoints: DnaPoint[];
  floatingTexts?: any[];
  targets: Record<SwarmType, { x: number; y: number }>;
  cameraX: number;
  cameraY: number;
  obstacles: { x: number; y: number; radius: number; type: 'boulder' | 'ancient_stump' | 'relic_stone'; name: string; visualVariation: number }[];
  foliage: { x: number; y: number; radius: number; type: 'fern_patch' | 'mossy_bush' | 'hollow_trunk'; name: string; density: number }[];
  dnaValue: number;
  waveValue: number;
  enemiesKilled: number;
  score: number;
  timeElapsed: number;
  nextWaveTime: number;
  lastSpawnTime: number;
  spawnInterval: number;
  lastRespawnTime: number;
  larvae: number;
  maxLarvae: number;
  lastLarvaPassiveTime: number;
  hasOutofLarvaeLogged: boolean;
  combatLogs: { text: string; tint: string; timer: number }[];
  fungalBombs: any[];
  firePools: any[];
  qrGrid: { cols: number; rows: number; cellSize: number; grid: number[]; hp: number[] } | null;
  difficulty: DifficultyType;
  shakeIntensity?: number;
  etherCrystals?: number;
  specialBlocksTotal?: number;
  specialBlocksRemaining?: number;
  hasWonConquest?: boolean;
}

export function spawnFloatingText(
  s: GameState,
  x: number,
  y: number,
  text: string,
  color: string,
  size = 10
) {
  if (!s.floatingTexts) {
    s.floatingTexts = [];
  }
  s.floatingTexts.push({
    id: Math.random().toString(),
    x,
    y: y - 5,
    text,
    color,
    size,
    vy: -1.4, // upward speed
    life: 0,
    maxLife: 45, // ticks
  });
}

export function damageWallCell(
  s: GameState,
  idx: number,
  damage: number,
  impactX: number,
  impactY: number,
  isFriendly: boolean = true
) {
  if (!s.qrGrid) return;
  const currentType = s.qrGrid.grid[idx];
  
  if (currentType === 5 || currentType === 6) {
    if (!isFriendly) return; // Non-friendly/Enemy hits crate -> solid impact but NO explosion trigger/activation!
    const col = idx % s.qrGrid.cols;
    const row = Math.floor(idx / s.qrGrid.cols);
    triggerCrateActivation(s, idx, col, row);
    return;
  }

  if (currentType !== 1 && currentType !== 4) return;

  s.qrGrid.hp[idx] -= damage;

  const sparkColor = currentType === 4 ? '#d946ef' : '#4b5563';
  if (Math.random() < 0.35) {
    s.particles.push({
      x: impactX,
      y: impactY,
      vx: (Math.random() - 0.5) * 3,
      vy: (Math.random() - 0.5) * 3,
      life: 0,
      maxLife: 15,
      size: 1.5 + Math.random() * 2,
      color: sparkColor,
      alpha: 0.85,
    });
  }

  if (s.qrGrid.hp[idx] <= 0) {
    const isSpecialBlock = currentType === 4;
    s.qrGrid.grid[idx] = 0; // Destroy block!

    if (isSpecialBlock) {
      gameAudio.playSquadHealCollected();
      
      if (s.specialBlocksRemaining !== undefined) {
        s.specialBlocksRemaining = Math.max(0, s.specialBlocksRemaining - 1);
      }

      const countLeft = s.specialBlocksRemaining ?? 0;
      s.combatLogs.push({
        text: `💠 BIOMATÉRIAU D'ÉTHER STRATÉGIQUE RÉCUPÉRÉ ! [Reste: ${countLeft}]`,
        tint: '#f472b6',
        timer: 180
      });

      const crystalCount = 5;
      for (let k = 0; k < crystalCount; k++) {
        const offsetCol = idx % s.qrGrid.cols;
        const offsetRow = Math.floor(idx / s.qrGrid.cols);
        const spawnX = offsetCol * s.qrGrid.cellSize + s.qrGrid.cellSize / 2 + (Math.random() - 0.5) * 20;
        const spawnY = offsetRow * s.qrGrid.cellSize + s.qrGrid.cellSize / 2 + (Math.random() - 0.5) * 20;
        
        s.dnaPoints.push({
          id: `ether-${idx}-${k}-${Math.random()}`,
          x: spawnX,
          y: spawnY,
          value: 1,
          magnetized: false,
          isEtherCrystal: true
        } as any);
      }

      for (let f = 0; f < 18; f++) {
        const tempAng = Math.random() * Math.PI * 2;
        const speed = 1.2 + Math.random() * 4.0;
        s.particles.push({
          x: impactX,
          y: impactY,
          vx: Math.cos(tempAng) * speed,
          vy: Math.sin(tempAng) * speed,
          life: 0,
          maxLife: 35 + Math.random() * 20,
          size: 2.2 + Math.random() * 2.5,
          color: '#d946ef',
          alpha: 0.95,
        });
      }

      if (countLeft === 0 && !s.hasWonConquest) {
        s.hasWonConquest = true;
        s.combatLogs.push({
          text: `👑 CONQUÊTE ACCOMPLIE ! TOUS LES BLOCS DE CODES SONT PURIFIÉS ! Score +10,000 pts`,
          tint: '#f43f5e',
          timer: 350
        });
        s.score += 10000;
        gameAudio.playUpgrade();
      }
    } else {
      s.combatLogs.push({ text: "CHEMIN OUVERT PAR DESTRUCTION DU QR CODE !", tint: '#34d399', timer: 120 });
      for (let f = 0; f < 10; f++) {
        s.particles.push({
          x: impactX,
          y: impactY,
          vx: (Math.random() - 0.5) * 2.8,
          vy: (Math.random() - 0.5) * 2.8,
          life: 0,
          maxLife: 25,
          size: 2.0 + Math.random() * 2,
          color: '#4b5563',
          alpha: 0.8,
        });
      }
    }
  }
}

/**
 * 3. ENEMY SPAWNER
 */
export function spawnEnemiesIfNeeded(
  s: GameState,
  dt: number,
  SIM_WIDTH: number,
  SIM_HEIGHT: number
) {
  const now = performance.now();
  if (now - s.lastSpawnTime > s.spawnInterval) {
    s.lastSpawnTime = now;

    const MAX_ENEMIES = 50;
    if (s.enemies.length >= MAX_ENEMIES) {
      return;
    }

    let extraSpawns = 0;
    if (s.difficulty === 'DUR') extraSpawns = 1;
    else if (s.difficulty === 'IMPOSSIBLE') extraSpawns = 2;

    let spawnCount = Math.floor(1 + s.waveValue * 0.6 + Math.random() * 2.0) + extraSpawns;

    if (s.enemies.length + spawnCount > MAX_ENEMIES) {
      spawnCount = MAX_ENEMIES - s.enemies.length;
    }

    if (spawnCount <= 0) return;

    for (let sc = 0; sc < spawnCount; sc++) {
      let ex = 0;
      let ey = 0;
      let isValid = false;

      for (let attempt = 0; attempt < 20; attempt++) {
        const spawnAngle = Math.random() * Math.PI * 2;
        const spawnDist = 600 + Math.random() * 150;
        ex = s.cameraX + Math.cos(spawnAngle) * spawnDist;
        ey = s.cameraY + Math.sin(spawnAngle) * spawnDist;

        ex = Math.max(30, Math.min(SIM_WIDTH - 30, ex));
        ey = Math.max(30, Math.min(SIM_HEIGHT - 30, ey));

        if (!(ex < 505 && ey < 505)) {
          isValid = true;
          break;
        }
      }

      if (!isValid) {
        if (Math.random() < 0.5) {
          ex = Math.max(510, ex);
        } else {
          ey = Math.max(510, ey);
        }
      }

      let eType = EnemyType.CRAWLER;
      const chooser = Math.random() * 100;

      if (s.waveValue >= 5 && chooser < 15) {
        eType = EnemyType.SPRINTER;
      } else if (s.waveValue >= 3 && chooser < 33) {
        eType = EnemyType.SPITTER;
      } else if (s.waveValue >= 2 && chooser < 50) {
        eType = EnemyType.EXPLOSIVE;
      } else if (s.waveValue >= 2 && chooser < 70) {
        eType = EnemyType.LOCUST;
      }

      const evolutionScale = Math.min(1.85, 1.05 + (s.waveValue - 1) * 0.12);

      let diffHpMultiplier = 1.1;
      let diffDmgMultiplier = 1.15;
      if (s.difficulty === 'DUR') {
        diffHpMultiplier = 1.62;
        diffDmgMultiplier = 1.55;
      } else if (s.difficulty === 'IMPOSSIBLE') {
        diffHpMultiplier = 2.35;
        diffDmgMultiplier = 2.20;
      }

      const hpScale = Math.pow(1.39, s.waveValue - 1) * diffHpMultiplier;
      const damageScale = Math.pow(1.27, s.waveValue - 1) * diffDmgMultiplier;

      let hp = Math.round(58 * hpScale);
      let speed = 1.45 + Math.random() * 0.45;
      let dval = 5;
      let size = Math.round(15 * evolutionScale);
      let color = '#dc2626';
      let damage = Math.round(25 * damageScale);

      if (eType === EnemyType.LOCUST) {
        hp = Math.round(330 * hpScale);
        speed = 0.70 + Math.random() * 0.2;
        dval = 20;
        size = Math.round(28 * evolutionScale);
        color = '#7f1d1d';
        damage = Math.round(62 * damageScale);
      } else if (eType === EnemyType.SPITTER) {
        hp = Math.round(82 * hpScale);
        speed = 1.10 + Math.random() * 0.3;
        dval = 12;
        size = Math.round(18 * evolutionScale);
        color = '#15803d';
        damage = Math.round(36 * damageScale);
      } else if (eType === EnemyType.SPRINTER) {
        hp = Math.round(48 * hpScale);
        speed = 4.0 + Math.random() * 0.8;
        dval = 15;
        size = Math.round(13 * evolutionScale);
        color = '#f43f5e';
        damage = Math.round(20 * damageScale);
      } else if (eType === EnemyType.EXPLOSIVE) {
        hp = Math.round(65 * hpScale);
        speed = 2.65 + Math.random() * 0.45;
        dval = 15;
        size = Math.round(17 * evolutionScale);
        color = '#f97316';
        damage = Math.round(185 * damageScale);
      }

      s.enemies.push({
        id: `enemy-${Date.now()}-${sc}-${Math.random()}`,
        type: eType,
        x: ex,
        y: ey,
        vx: 0,
        vy: 0,
        hp,
        maxHp: hp,
        speed,
        rewardDna: dval,
        damage,
        size,
        color,
        lastAttackTime: 0,
        rangedCooldown: Math.random() * 1.5,
      });
    }
  }
}

/**
 * 4. ANIMATE ENEMIES (Attack and movement targeting the Queen Mother)
 */
export function updateEnemiesMovement(
  s: GameState,
  dt: number,
  upgrades: Upgrades,
  onQueenHp: (hp: number, maxHp: number) => void
) {
  const enemyGrid = new SpatialHashGrid(100);
  s.enemies.forEach(ene => {
    enemyGrid.insert({
      id: ene.id,
      x: ene.x,
      y: ene.y,
      radius: ene.size / 2,
      team: 'enemies',
      ref: ene
    });
  });
  (s as any)._enemyGrid = enemyGrid;

  const sortedInsects = [...s.insects].sort((a, b) => {
    const aIsQueen = a.type === SwarmType.QUEEN ? 1 : 0;
    const bIsQueen = b.type === SwarmType.QUEEN ? 1 : 0;
    return aIsQueen - bIsQueen;
  });

  s.enemies.forEach(ene => {
    // Proximity catch-up: Quietly and seamlessly relocate enemies that get too far from the Queen (e.g. > 1200px)
    // to the outskirts of the player's screen (e.g. 550px - 700px away). This ensures they remain active,
    // don't waste the maximum enemy cap on empty parts of the map, and keep up the action seamlessly without visual clutter.
    const queen = s.insects.find(ins => ins.type === SwarmType.QUEEN);
    if (queen) {
      const qDx = ene.x - queen.x;
      const qDy = ene.y - queen.y;
      const qDist = Math.sqrt(qDx * qDx + qDy * qDy);
      if (qDist > 1200) {
        // Relocate back to the outskirts of the combat zone (approx 550px - 700px away)
        const warpAngle = Math.random() * Math.PI * 2;
        const warpDist = 550 + Math.random() * 120;
        ene.x = queen.x + Math.cos(warpAngle) * warpDist;
        ene.y = queen.y + Math.sin(warpAngle) * warpDist;

        // Ensure not landing inside protective starting Oasis
        if (ene.x < 505 && ene.y < 505) {
          ene.x += 510;
          ene.y += 510;
        }

        // Keep within map boundaries
        const simW = s.qrGrid ? s.qrGrid.cols * s.qrGrid.cellSize : 2500;
        const simH = s.qrGrid ? s.qrGrid.rows * s.qrGrid.cellSize : 2000;
        ene.x = Math.max(30, Math.min(simW - 30, ene.x));
        ene.y = Math.max(30, Math.min(simH - 30, ene.y));

        ene.vx = 0;
        ene.vy = 0;
      }
    }

    let eneInFoliage = false;
    s.foliage.forEach(f => {
      const dSq = (ene.x - f.x) ** 2 + (ene.y - f.y) ** 2;
      if (dSq < f.radius * f.radius) {
        eneInFoliage = true;
      }
    });
    ene.inFoliage = eneInFoliage;

    // Find the best visible insect target based on proximity and foliage stealth
    let bestTarget: { x: number; y: number; dist: number; ref: any } | null = null;
    
    s.insects.forEach(ins => {
      const isQueen = ins.type === SwarmType.QUEEN;
      const tDx = ins.x - ene.x;
      const tDy = ins.y - ene.y;
      const tDist = Math.sqrt(tDx * tDx + tDy * tDy);

      // Check if this insect is in foliage
      let insInFoliage = false;
      s.foliage.forEach(f => {
        const bdSq = (ins.x - f.x) ** 2 + (ins.y - f.y) ** 2;
        if (bdSq < f.radius * f.radius) {
          insInFoliage = true;
        }
      });

      // Check if this insect is in a protective Healing Oasis pond
      let insInOasis = false;
      if (s.qrGrid) {
        const col = Math.floor(ins.x / s.qrGrid.cellSize);
        const row = Math.floor(ins.y / s.qrGrid.cellSize);
        if (col >= 0 && col < s.qrGrid.cols && row >= 0 && row < s.qrGrid.rows) {
          const idx = row * s.qrGrid.cols + col;
          if (s.qrGrid.grid[idx] === 2) {
            insInOasis = true;
          }
        }
      } else {
        if (ins.x < 500 && ins.y < 500) {
          insInOasis = true;
        }
      }

      // Target stealth logic:
      // If the target is hiding inside a foliage canopy or a sacred Oasis pond, detection range is much smaller (75px)
      // If out in the open: the Queen is visible map-wide (999999px), but other squad team members are spotted up to 300px away.
      const isStealth = insInFoliage || insInOasis;
      const detectRange = isStealth ? 75 : (isQueen ? 999999 : 300);

      if (tDist < detectRange) {
        if (!bestTarget || tDist < bestTarget.dist) {
          bestTarget = { x: ins.x, y: ins.y, dist: tDist, ref: ins };
        }
      }
    });

    let esepX = 0, esepY = 0;
    const nearby = enemyGrid.queryNearby(ene.x, ene.y, ene.size * 2, 'enemies');
    nearby.forEach(ent => {
      const otherE = ent.ref as Enemy;
      if (otherE.id !== ene.id) {
        const dSq = (otherE.x - ene.x) ** 2 + (otherE.y - ene.y) ** 2;
        const limit = (ene.size + otherE.size) * 0.8;
        if (dSq < limit * limit) {
          const di = Math.sqrt(dSq) || 0.1;
          esepX += (ene.x - otherE.x) / di;
          esepY += (ene.y - otherE.y) / di;
        }
      }
    });

    const hasTarget = bestTarget !== null;

    if (hasTarget && bestTarget) {
      const dx = bestTarget.x - ene.x;
      const dy = bestTarget.y - ene.y;
      const dist = bestTarget.dist || 1;

      if (ene.type === EnemyType.SPITTER && dist < 240) {
        ene.vx *= 0.8;
        ene.vy *= 0.8;
        ene.rangedCooldown -= dt;
        if (ene.rangedCooldown <= 0) {
          ene.rangedCooldown = 2.4 + Math.random() * 1.5;
          s.projectiles.push({
            id: `proj-enemy-${Date.now()}-${Math.random()}`,
            x: ene.x,
            y: ene.y,
            vx: (dx / dist) * 6,
            vy: (dy / dist) * 6,
            damage: ene.damage,
            color: '#22c55e',
            size: 6,
            isEnemy: true,
            knockback: 1,
            splashRadius: 0,
            type: 'ENEMY',
            startX: ene.x,
            startY: ene.y,
            maxRange: 240,
          });
        }
      } else {
        // Apply friction/drag to make movement snappy and prevent infinite backward drift from high crowd forces
        ene.vx = ene.vx * 0.82 + (dx / dist) * ene.speed * 0.18 + esepX * 0.08;
        ene.vy = ene.vy * 0.82 + (dy / dist) * ene.speed * 0.18 + esepY * 0.08;

        const curSp = Math.sqrt(ene.vx * ene.vx + ene.vy * ene.vy) || 1;
        if (curSp > ene.speed) {
          ene.vx = (ene.vx / curSp) * ene.speed;
          ene.vy = (ene.vy / curSp) * ene.speed;
        }

        ene.x += ene.vx;
        ene.y += ene.vy;
      }
    } else {
      // Wandering state: The user is hidden (Queen in foliage) and no small boids are within our perimeter.
      if ((ene as any).wanderAngle === undefined) {
        (ene as any).wanderAngle = Math.random() * Math.PI * 2;
      }
      
      // Rotate slowly and drift organically
      (ene as any).wanderAngle += (Math.random() - 0.5) * 0.16;
      const wDx = Math.cos((ene as any).wanderAngle);
      const wDy = Math.sin((ene as any).wanderAngle);

      // Add a gentle attraction towards the Queen Mother even in stealth, ensuring they still march towards her area
      let wanderBiasX = 0;
      let wanderBiasY = 0;
      const queen = s.insects.find(ins => ins.type === SwarmType.QUEEN);
      if (queen) {
        const qDx = queen.x - ene.x;
        const qDy = queen.y - ene.y;
        const qDist = Math.sqrt(qDx * qDx + qDy * qDy) || 1;
        // Gentle pull towards the queen so they migrate towards her instead of backing off aimlessly
        wanderBiasX = (qDx / qDist) * 0.38;
        wanderBiasY = (qDy / qDist) * 0.38;
      }

      // Wander at an elegant slow speed with friction and bias
      const wanderSpeed = ene.speed * 0.3;
      ene.vx = ene.vx * 0.82 + (wDx * 0.62 + wanderBiasX) * wanderSpeed * 0.18 + esepX * 0.08;
      ene.vy = ene.vy * 0.82 + (wDy * 0.62 + wanderBiasY) * wanderSpeed * 0.18 + esepY * 0.08;

      const curSp = Math.sqrt(ene.vx * ene.vx + ene.vy * ene.vy) || 1;
      if (curSp > wanderSpeed) {
        ene.vx = (ene.vx / curSp) * wanderSpeed;
        ene.vy = (ene.vy / curSp) * wanderSpeed;
      }

      ene.x += ene.vx;
      ene.y += ene.vy;
    }

    const kx = ene.knockbackX ?? 0;
    const ky = ene.knockbackY ?? 0;
    if (Math.abs(kx) > 0.01 || Math.abs(ky) > 0.01) {
      ene.x += kx;
      ene.y += ky;
      ene.knockbackX = kx * 0.82;
      ene.knockbackY = ky * 0.82;
    }

    if (ene.type === EnemyType.EXPLOSIVE) {
      let exploded = false;
      s.insects.forEach(ins => {
        if (exploded) return;
        const radiusLimit = ene.size / 2 + (ins.type === SwarmType.QUEEN ? 28 : 10);
        const dSq = (ene.x - ins.x) ** 2 + (ene.y - ins.y) ** 2;
        if (dSq < radiusLimit * radiusLimit) {
          exploded = true;
          ene.hp = 0;

          const blastRadius = 95;
          const blastDmg = ene.damage;

          for (let pi = 0; pi < 22; pi++) {
            const angle = Math.random() * Math.PI * 2;
            const velocity = 2.0 + Math.random() * 4.5;
            s.particles.push({
              x: ene.x,
              y: ene.y,
              vx: Math.cos(angle) * velocity,
              vy: Math.sin(angle) * velocity,
              life: 0,
              maxLife: 25,
              size: 2.2 + Math.random() * 3.5,
              color: '#f97316',
              alpha: 0.95,
            });
          }

          s.combatLogs.push({ text: "ALERTE SÉCURITÉ // DÉTONATION D'UN PARASITE VOLATIL !", tint: '#f43f5e', timer: 120 });

          s.insects.forEach(targetIns => {
            const targetDSq = (targetIns.x - ene.x) ** 2 + (targetIns.y - ene.y) ** 2;
            if (targetDSq < blastRadius * blastRadius) {
              const bDist = Math.sqrt(targetDSq) || 1;
              const bFactor = 1 - (bDist / blastRadius) * 0.45;
              const realD = Math.round(blastDmg * bFactor);

              if (targetIns.type === SwarmType.QUEEN) {
                s.queenHp -= realD;
                targetIns.flashTimer = 0.25;
                onQueenHp(s.queenHp, s.queenMaxHp);
                spawnFloatingText(s, targetIns.x, targetIns.y, `-${realD}`, '#f43f5e', 14);
                logUnitDamage(s, SwarmType.QUEEN, realD, 'EXPLOSIVE_PARASITE');
              } else {
                targetIns.hp -= realD;
                targetIns.flashTimer = 0.25;
                spawnFloatingText(s, targetIns.x, targetIns.y, `-${realD}`, '#f97316', 9);
                logUnitDamage(s, targetIns.type, realD, 'EXPLOSIVE_PARASITE');
              }

              targetIns.burnTimer = 2.5;

              targetIns.vx += ((targetIns.x - ene.x) / bDist) * 4.0;
              targetIns.vy += ((targetIns.y - ene.y) / bDist) * 4.0;
            }
          });

          if (s.qrGrid) {
            const cellC = Math.floor(ene.x / s.qrGrid.cellSize);
            const cellR = Math.floor(ene.y / s.qrGrid.cellSize);
            for (let r = cellR - 1; r <= cellR + 1; r++) {
              for (let c = cellC - 1; c <= cellC + 1; c++) {
                if (r < 0 || r >= s.qrGrid.rows || c < 0 || c >= s.qrGrid.cols) continue;
                const idx = r * s.qrGrid.cols + c;
                if (s.qrGrid.grid[idx] === 1 || s.qrGrid.grid[idx] === 4 || s.qrGrid.grid[idx] === 5 || s.qrGrid.grid[idx] === 6) {
                  const cellCenterY = r * s.qrGrid.cellSize + s.qrGrid.cellSize / 2;
                  const cellCenterX = c * s.qrGrid.cellSize + s.qrGrid.cellSize / 2;
                  const wDSq = (cellCenterX - ene.x) ** 2 + (cellCenterY - ene.y) ** 2;
                  if (wDSq < (blastRadius * 1.05) ** 2) {
                    damageWallCell(s, idx, blastDmg * 1.5, cellCenterX, cellCenterY, false);
                  }
                }
              }
            }
          }
        }
      });
    }

    s.obstacles.forEach(o => {
      const odx = ene.x - o.x;
      const ody = ene.y - o.y;
      const odistSq = odx * odx + ody * ody;
      const minDistance = o.radius + (ene.size / 2);
      if (odistSq < minDistance * minDistance) {
        const odist = Math.sqrt(odistSq) || 1;
        const ooverlap = minDistance - odist;
        ene.x += (odx / odist) * ooverlap;
        ene.y += (ody / odist) * ooverlap;
        ene.vx = (ene.vx + (odx / odist) * 0.5) * 0.5;
        ene.vy = (ene.vy + (ody / odist) * 0.5) * 0.5;
      }
    });

    if (s.qrGrid) {
      resolveWallCollisions(ene, ene.size / 2, s.qrGrid, true);
    }

    let collidedInsect: Insect | null = null;
    let minDistanceSq = Infinity;

    sortedInsects.forEach(ins => {
      const hitLimit = ene.size / 2 + (ins.type === SwarmType.QUEEN ? 38 : 16);
      const distanceSq = (ene.x - ins.x) ** 2 + (ene.y - ins.y) ** 2;
      if (distanceSq < hitLimit * hitLimit) {
        if (!collidedInsect) {
          collidedInsect = ins;
          minDistanceSq = distanceSq;
        } else if (collidedInsect.type === SwarmType.QUEEN && ins.type !== SwarmType.QUEEN) {
          collidedInsect = ins;
          minDistanceSq = distanceSq;
        } else if (collidedInsect.type !== SwarmType.QUEEN && ins.type !== SwarmType.QUEEN) {
          if (distanceSq < minDistanceSq) {
            collidedInsect = ins;
            minDistanceSq = distanceSq;
          }
        }
      }
    });

    if (collidedInsect) {
      const targetEntity: Insect = collidedInsect;
      const nowMs = performance.now();
      if (nowMs - ene.lastAttackTime > 1200) {
        ene.lastAttackTime = nowMs;

        let effectiveDmg = ene.damage;
        const reduction = targetEntity.type === SwarmType.QUEEN 
          ? Math.min(0.75, (upgrades.general?.queenHp ?? 0) * 0.05)
          : Math.min(0.75, (upgrades[targetEntity.type]?.hp ?? 0) * 0.04);
        const etherShieldLevel = upgrades.ether?.shield ?? 0;
        const etherReduction = 1 - Math.min(0.75, etherShieldLevel * 0.25);
        effectiveDmg = Math.max(1, Math.round(effectiveDmg * (1 - reduction) * etherReduction));

        if (targetEntity.type === SwarmType.QUEEN) {
          s.queenHp -= effectiveDmg;
          targetEntity.flashTimer = 0.25;
          onQueenHp(s.queenHp, s.queenMaxHp);
          spawnFloatingText(s, targetEntity.x, targetEntity.y, `-${effectiveDmg}`, '#f43f5e', 14);
          logUnitDamage(s, SwarmType.QUEEN, effectiveDmg, 'MELEE');
          for (let i = 0; i < 5; i++) {
            s.particles.push({
              x: targetEntity.x,
              y: targetEntity.y,
              vx: (Math.random() - 0.5) * 4,
              vy: (Math.random() - 0.5) * 4,
              life: 0,
              maxLife: 20,
              size: 2,
              color: '#ffffff',
              alpha: 1,
            });
          }
        } else {
          targetEntity.hp -= effectiveDmg;
          targetEntity.flashTimer = 0.25;
          spawnFloatingText(s, targetEntity.x, targetEntity.y, `-${effectiveDmg}`, '#f97316', 10);
          logUnitDamage(s, targetEntity.type, effectiveDmg, 'MELEE');
          for (let i = 0; i < 3; i++) {
            s.particles.push({
              x: targetEntity.x,
              y: targetEntity.y,
              vx: (Math.random() - 0.5) * 3,
              vy: (Math.random() - 0.5) * 3,
              life: 0,
              maxLife: 15,
              size: 1.5,
              color: SWARM_PROFILES[targetEntity.type].color,
              alpha: 0.9,
            });
          }

          if (targetEntity.hp <= 0) {
            s.insects = s.insects.filter(i => i.id !== targetEntity.id);

            for (let i = 0; i < 15; i++) {
              const spiralAngle = Math.random() * Math.PI * 2;
              s.particles.push({
                x: targetEntity.x,
                y: targetEntity.y,
                vx: Math.cos(spiralAngle) * (1 + Math.random() * 2),
                vy: Math.sin(spiralAngle) * (1 + Math.random() * 2),
                life: 0,
                maxLife: 30 + Math.random() * 20,
                size: 1.5 + Math.random() * 2,
                color: SWARM_PROFILES[targetEntity.type].color,
                alpha: 0.8,
              });
            }
          }
        }
      }
    }
  });
}
