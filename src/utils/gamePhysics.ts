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
  Shockwave,
  DnaPoint,
  FloatingText,
  FungalBomb,
  FirePool,
  Upgrades,
  DifficultyType,
} from '../types';
import { gameAudio } from './gameAudio';
import { performanceConfig } from './performanceConfig';
// Modular Physics Extractions
import { resolveWallCollisions, SpatialHashGrid } from './physics/collisions';
import { spawnEnemiesIfNeeded, updateEnemiesMovement } from './physics/enemySpawning';
import { generateQrCodeMap, damageWallCell } from './physics/map';
import { logUnitDamage } from './physics/damageLogger';
import { checkCrateContact, triggerCrateActivation, triggerLabyrinthExplosion } from './physics/crates';

export { resolveWallCollisions, spawnEnemiesIfNeeded, updateEnemiesMovement, generateQrCodeMap, damageWallCell };


interface GameState {
  language?: 'FR' | 'EN';
  queenHp: number;
  queenMaxHp: number;
  insects: Insect[];
  enemies: Enemy[];
  projectiles: Projectile[];
  particles: Particle[];
  dnaPoints: DnaPoint[];
  floatingTexts?: FloatingText[]; // dynamic floating numbers / numbers where they happen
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
  fungalBombs: FungalBomb[];
  firePools: FirePool[];
  shockwaves: Shockwave[];
  qrGrid: { cols: number; rows: number; cellSize: number; grid: number[]; hp: number[] };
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

/**
 * 1. REGENERATE / RESPAWN INSECTS PER TIME
 */
export function respawnInsects(
  s: GameState,
  dt: number,
  upgrades: Upgrades,
  onQueenHp: (hp: number, maxHp: number) => void
) {
  const now = performance.now();

  const larvaeCapUpgrade = upgrades.general?.larvaeCap ?? 0;
  s.maxLarvae = 15 + larvaeCapUpgrade * 3;

  // Check if Queen is in sacred Oasis
  const queen = s.insects.find(i => i.type === SwarmType.QUEEN);
  let queenInOasis = false;
  if (queen) {
    if (s.qrGrid) {
      const col = Math.floor(queen.x / s.qrGrid.cellSize);
      const row = Math.floor(queen.y / s.qrGrid.cellSize);
      if (col >= 0 && col < s.qrGrid.cols && row >= 0 && row < s.qrGrid.rows) {
        const idx = row * s.qrGrid.cols + col;
        if (s.qrGrid.grid[idx] === 2) {
          queenInOasis = true;
        }
      }
    } else {
      if (queen.x < 500 && queen.y < 500) {
        queenInOasis = true;
      }
    }
  }

  // Passive egg regeneration (approx every 12 sec base, reduced by pheromones upgrade)
  let passiveInterval = Math.max(1500, 12000 - (upgrades.general?.larvaeCap ?? 0) * 900);
  if (queenInOasis) {
    // 2.5x faster egg incubation inside the celestial Oasis reservoirs!
    passiveInterval /= 2.5;
  }

  if (now - s.lastLarvaPassiveTime > passiveInterval) {
    s.lastLarvaPassiveTime = now;
    if (s.larvae < s.maxLarvae) {
      s.larvae += 1;
      if (queen) {
        // Spawn spawning yellow and cyan particles
        const particleCount = queenInOasis ? 15 : 6;
        for (let i = 0; i < particleCount; i++) {
          const a = Math.random() * Math.PI * 2;
          s.particles.push({
            x: queen.x,
            y: queen.y,
            vx: Math.cos(a) * (1 + Math.random()) * (queenInOasis ? 1.5 : 1),
            vy: Math.sin(a) * (1 + Math.random()) * (queenInOasis ? 1.5 : 1),
            life: 0,
            maxLife: queenInOasis ? 30 : 20,
            size: queenInOasis ? 2.3 : 1.8,
            color: queenInOasis ? (Math.random() < 0.65 ? '#22d3ee' : '#fbbf24') : '#fbbf24',
            alpha: 0.9,
          });
        }

        if (queenInOasis) {
          spawnFloatingText(s, queen.x, queen.y - 15, "🥚 INCUBATION ESSOR (+150%)", '#22d3ee', 11);
        }
      }
    }
  }

  // Respawn missing defenders using existing larvae
  const respawnInterval = Math.max(300, 2500 - (upgrades.general?.larvaeCap ?? 0) * 180);
  if (now - s.lastRespawnTime > respawnInterval) {
    s.lastRespawnTime = now;

    // Determine missing count per swarm type
    const SMGCount = s.insects.filter(i => i.type === SwarmType.SMG).length;
    const SHOTGUNCount = s.insects.filter(i => i.type === SwarmType.SHOTGUN).length;
    const SNIPERCount = s.insects.filter(i => i.type === SwarmType.SNIPER).length;
    const GRENADECount = s.insects.filter(i => i.type === SwarmType.GRENADE).length;

    let buildType: SwarmType | null = null;
    if (SMGCount < SWARM_PROFILES[SwarmType.SMG].count) buildType = SwarmType.SMG;
    else if (SHOTGUNCount < SWARM_PROFILES[SwarmType.SHOTGUN].count) buildType = SwarmType.SHOTGUN;
    else if (SNIPERCount < SWARM_PROFILES[SwarmType.SNIPER].count) buildType = SwarmType.SNIPER;
    else if (GRENADECount < SWARM_PROFILES[SwarmType.GRENADE].count) buildType = SwarmType.GRENADE;

    if (buildType) {
      if (s.larvae > 0) {
        s.larvae -= 1;
        const q = s.insects[0]; // Queen position context
        const spawnX = q ? q.x : 250;
        const spawnY = q ? q.y : 250;

        const baseMaxHp = buildType === SwarmType.SHOTGUN ? 150 : buildType === SwarmType.SNIPER ? 80 : 100;
        const hpLevel = upgrades[buildType]?.hp ?? 0;
        const upgradedMaxHp = Math.round(baseMaxHp * (1 + hpLevel * 0.05));

        s.insects.push({
          id: `${buildType}-${Date.now()}-${Math.random()}`,
          type: buildType,
          x: spawnX + (Math.random() - 0.5) * 40,
          y: spawnY + (Math.random() - 0.5) * 40,
          vx: (Math.random() - 0.5) * 1.2,
          vy: (Math.random() - 0.5) * 1.2,
          hp: upgradedMaxHp,
          maxHp: upgradedMaxHp,
          angle: Math.random() * Math.PI * 2,
          lastShotTime: 0,
          targetEnemyId: null,
        });

        const pColor = SWARM_PROFILES[buildType].color;
        // spawn spawn flashes
        for (let i = 0; i < 10; i++) {
          const rA = Math.random() * Math.PI * 2;
          s.particles.push({
            x: spawnX,
            y: spawnY,
            vx: Math.cos(rA) * (1.2 + Math.random() * 2),
            vy: Math.sin(rA) * (1.2 + Math.random() * 2),
            life: 0,
            maxLife: 28,
            size: 2,
            color: pColor,
            alpha: 1,
          });
        }

        s.combatLogs.push({
          text: `• RECONSTITUTION DE L'ESSAIM (${SWARM_PROFILES[buildType].name})`,
          tint: pColor,
          timer: 120,
        });
      } else if (!s.hasOutofLarvaeLogged) {
        s.hasOutofLarvaeLogged = true;
        s.combatLogs.push({
          text: "STAL ACTIF // LARVES ÉPUISÉES (ACHETEZ-EN EN CLIQUANT EN BAS)",
          tint: '#f43f5e',
          timer: 200,
        });
      }
    } else {
      s.hasOutofLarvaeLogged = false;
    }
  }

  // Removed passive heal outside the Oasis as requested by the user.
}

/**
 * 2. BOIDS FLOCKING & SIMULATION FOR ALLIES
 */
export function updateBoidsFlocking(
  s: GameState,
  upgrades: Upgrades,
  SIM_WIDTH: number,
  SIM_HEIGHT: number,
  onQueenHp: (hp: number, maxHp: number) => void
) {
  // Pre-group insects by type once per frame to avoid O(N^2) loop overhead
  const insectsByType: Record<string, Insect[]> = {};
  s.insects.forEach(ins => {
    if (!insectsByType[ins.type]) {
      insectsByType[ins.type] = [];
    }
    insectsByType[ins.type].push(ins);
  });

  s.insects.forEach(ins => {
    // Tick down dashTimer and dashCooldown
    if (ins.dashTimer && ins.dashTimer > 0) {
      ins.dashTimer -= 0.016; // Decay active dash timer
      if (ins.dashTimer <= 0) {
        ins.dashTimer = 0;
        (ins as any).hitEnemies = []; // Clear current targets hit in this dash
      }
    } else {
      ins.dashTimer = 0;
    }

    if (ins.dashCooldown && ins.dashCooldown > 0) {
      ins.dashCooldown -= 0.016;
      if (ins.dashCooldown <= 0) {
        ins.dashCooldown = 0;
      }
    } else {
      ins.dashCooldown = 0;
    }

    // Find flock brothers using our pre-grouped cache
    const neighbors = (insectsByType[ins.type] || []).filter(other => other.id !== ins.id);
    const target = s.targets[ins.type];

    // Steering vectors
    let alignX = 0, alignY = 0;
    let sepX = 0, sepY = 0;
    let cohX = 0, cohY = 0;
    let pullX = 0, pullY = 0;

    // Group centers of mass
    let avgX = 0, avgY = 0;
    let avgVx = 0, avgVy = 0;

    neighbors.forEach(n => {
      avgX += n.x;
      avgY += n.y;
      avgVx += n.vx;
      avgVy += n.vy;

      // Separation (keep space)
      const distSq = (ins.x - n.x) ** 2 + (ins.y - n.y) ** 2;
      const limitDist = ins.type === SwarmType.QUEEN ? 120 : 25;
      if (distSq < limitDist * limitDist) {
        const dist = Math.sqrt(distSq) || 0.1;
        sepX += (ins.x - n.x) / dist;
        sepY += (ins.y - n.y) / dist;
      }
    });

    if (neighbors.length > 0) {
      avgX /= neighbors.length;
      avgY /= neighbors.length;
      avgVx /= neighbors.length;
      avgVy /= neighbors.length;

      // Cohesion (pull back to flock center)
      cohX = (avgX - ins.x) * 0.01;
      cohY = (avgY - ins.y) * 0.01;

      // Alignment (match velocity of classmates)
      alignX = (avgVx - ins.vx) * 0.05;
      alignY = (avgVy - ins.vy) * 0.05;
    }

    if (ins.dashTimer > 0) {
      // Overriding velocity sets during active dash and doesn't apply drag or normal speed controls
      ins.vx = ins.dashVx ?? 0;
      ins.vy = ins.dashVy ?? 0;

      // Spawns dust / energetic traces off of dashing unit
      if (Math.random() < 0.45) {
        s.particles.push({
          x: ins.x + (Math.random() - 0.5) * 8,
          y: ins.y + (Math.random() - 0.5) * 8,
          vx: -ins.vx * 0.18 + (Math.random() - 0.5) * 0.4,
          vy: -ins.vy * 0.18 + (Math.random() - 0.5) * 0.4,
          life: 0,
          maxLife: 15 + Math.random() * 10,
          size: ins.type === SwarmType.QUEEN ? 3.0 : 2.0,
          color: SWARM_PROFILES[ins.type].color,
          alpha: 0.8,
        });
      }

      // Check collision with crawler enemies for kinetic dash strikes
      s.enemies.forEach(ene => {
        const distSq = (ins.x - ene.x) ** 2 + (ins.y - ene.y) ** 2;
        const hitLimit = (ins.type === SwarmType.QUEEN ? 38 : 22) + ene.size / 2;
        if (distSq < hitLimit * hitLimit) {
          if (!(ins as any).hitEnemies) {
            (ins as any).hitEnemies = [];
          }
          if (!(ins as any).hitEnemies.includes(ene.id)) {
            (ins as any).hitEnemies.push(ene.id);
            const baseDmg = ins.type === SwarmType.QUEEN ? 120 : 75;
            const dmgUpgrade = ins.type === SwarmType.QUEEN 
              ? 1 + (upgrades.general?.queenAttack ?? 0) * 0.20
              : 1 + (upgrades[ins.type]?.damage ?? 0) * 0.15;
            const finalDmg = Math.round(baseDmg * dmgUpgrade);
            ene.hp -= finalDmg;
            ene.flashTimer = 0.12;

            // Punchy text feedback
            spawnFloatingText(s, ene.x, ene.y, `${finalDmg} ⚡DASH`, '#a855f7', 12);

            // High custom knockback bypass vector
            const dx = ene.x - ins.x;
            const dy = ene.y - ins.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            ene.knockbackX = (ene.knockbackX ?? 0) + (dx / dist) * 12;
            ene.knockbackY = (ene.knockbackY ?? 0) + (dy / dist) * 12;

            // Spawn bright orange splatter sparks
            for (let c = 0; c < 3; c++) {
              s.particles.push({
                x: ene.x,
                y: ene.y,
                vx: (dx / dist) * 2 + (Math.random() - 0.5) * 2,
                vy: (dy / dist) * 2 + (Math.random() - 0.5) * 2,
                life: 0,
                maxLife: 15,
                size: 2,
                color: '#f97316',
                alpha: 0.9,
              });
            }
          }
        }
      });
    } else {
      let avoidX = 0;
      let avoidY = 0;

      // Avoidance for Round Obstacles (boulders, ancient stumps, relic stones)
      s.obstacles.forEach(o => {
        const dx = o.x - ins.x;
        const dy = o.y - ins.y;
        const distSq = dx * dx + dy * dy;
        // Lookahead bounds: radius plus padding
        const minDistance = o.radius + (ins.type === SwarmType.QUEEN ? 42 : 28);

        if (distSq < minDistance * minDistance) {
          const dist = Math.sqrt(distSq) || 0.1;
          const strength = (1 - dist / minDistance) * 1.6;

          // Pure repel away force
          const awayX = -dx / dist;
          const awayY = -dy / dist;

          // Calculate ideal tangential detour steering
          const tx = target ? target.x - ins.x : ins.vx;
          const ty = target ? target.y - ins.y : ins.vy;
          const tLen = Math.sqrt(tx * tx + ty * ty) || 1;
          const ntx = tx / tLen;
          const nty = ty / tLen;

          const perp1X = -awayY;
          const perp1Y = awayX;
          const perp2X = awayY;
          const perp2Y = -awayX;

          const dot1 = perp1X * ntx + perp1Y * nty;
          const dot2 = perp2X * ntx + perp2Y * nty;

          const steerX = dot1 > dot2 ? perp1X : perp2X;
          const steerY = dot1 > dot2 ? perp1Y : perp2Y;

          avoidX += (awayX * 0.45 + steerX * 0.95) * strength;
          avoidY += (awayY * 0.45 + steerY * 0.95) * strength;
        }
      });

      // Avoidance for solid QR design grid walls
      if (s.qrGrid) {
        const { cols, rows, cellSize, grid } = s.qrGrid;
        const col = Math.floor(ins.x / cellSize);
        const row = Math.floor(ins.y / cellSize);

        // Check 5x5 block neighborhood to enable foresight and fluid steering around corners
        for (let r = row - 2; r <= row + 2; r++) {
          for (let c = col - 2; c <= col + 2; c++) {
            if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
            const cellType = grid[r * cols + c];
            const isSolid = cellType === 1 || cellType === 4 || cellType === 5 || cellType === 6;
            if (isSolid) {
              const ox = c * cellSize + cellSize / 2;
              const oy = r * cellSize + cellSize / 2;
              const dx = ox - ins.x;
              const dy = oy - ins.y;
              const distSq = dx * dx + dy * dy;

              const lookaheadRange = cellSize * 1.25 + (ins.type === SwarmType.QUEEN ? 18 : 0);
              if (distSq < lookaheadRange * lookaheadRange) {
                const dist = Math.sqrt(distSq) || 0.1;
                const strength = (1 - dist / lookaheadRange) * 1.8;

                const awayX = -dx / dist;
                const awayY = -dy / dist;

                const tx = target ? target.x - ins.x : ins.vx;
                const ty = target ? target.y - ins.y : ins.vy;
                const tLen = Math.sqrt(tx * tx + ty * ty) || 1;
                const ntx = tx / tLen;
                const nty = ty / tLen;

                const perp1X = -awayY;
                const perp1Y = awayX;
                const perp2X = awayY;
                const perp2Y = -awayX;

                const dot1 = perp1X * ntx + perp1Y * nty;
                const dot2 = perp2X * ntx + perp2Y * nty;

                const steerX = dot1 > dot2 ? perp1X : perp2X;
                const steerY = dot1 > dot2 ? perp1Y : perp2Y;

                avoidX += (awayX * 0.5 + steerX * 1.05) * strength;
                avoidY += (awayY * 0.5 + steerY * 1.05) * strength;
              }
            }
          }
        }
      }

      // Pull to swarm target point
      if (target) {
        const dx = target.x - ins.x;
        const dy = target.y - ins.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Stronger pull if far, gentler when close
        const speedFactor = ins.type === SwarmType.QUEEN ? 0.08 : 0.06;
        if (dist > 15) {
          pullX = (dx / dist) * speedFactor * 1.8;
          pullY = (dy / dist) * speedFactor * 1.8;
        } else {
          pullX = dx * 0.01;
          pullY = dy * 0.01;
        }
      }

      // Apply forces (including wings flutter vibration and intelligent pathfinding avoidance vector)
      const jitterFactor = ins.type === SwarmType.QUEEN ? 0.02 : 0.12;
      ins.vx += alignX + sepX * 0.15 + cohX + pullX + avoidX * 0.75 + (Math.random() - 0.5) * jitterFactor;
      ins.vy += alignY + sepY * 0.15 + cohY + pullY + avoidY * 0.75 + (Math.random() - 0.5) * jitterFactor;

      // Drag
      ins.vx *= 0.95;
      ins.vy *= 0.95;

      // Absolute speed envelope by unit
      let maxSpeed = 3.0;
      if (ins.type === SwarmType.SMG) maxSpeed = 4.2;
      if (ins.type === SwarmType.SNIPER) maxSpeed = 3.2;
      if (ins.type === SwarmType.SHOTGUN) maxSpeed = 2.6;
      if (ins.type === SwarmType.GRENADE) maxSpeed = 2.3;
      if (ins.type === SwarmType.QUEEN) maxSpeed = 1.6;

      // Upgrade speed factor
      let speedUpgradeLvl = 0;
      if (ins.type === SwarmType.QUEEN) {
        speedUpgradeLvl = upgrades.general?.queenSpeed ?? 0;
      } else {
        speedUpgradeLvl = upgrades[ins.type]?.cooldown ?? 0; // Cooldown/Agilité upgrade gives move speed too!
      }
      maxSpeed = maxSpeed * (1 + speedUpgradeLvl * 0.10);

      const speed = Math.sqrt(ins.vx * ins.vx + ins.vy * ins.vy);
      if (speed > maxSpeed) {
        ins.vx = (ins.vx / speed) * maxSpeed;
        ins.vy = (ins.vy / speed) * maxSpeed;
      }
    }

    // Update location
    ins.x += ins.vx;
    ins.y += ins.vy;

    const kx = ins.knockbackX ?? 0;
    const ky = ins.knockbackY ?? 0;
    if (Math.abs(kx) > 0.01 || Math.abs(ky) > 0.01) {
      ins.x += kx;
      ins.y += ky;
      ins.knockbackX = kx * 0.82;
      ins.knockbackY = ky * 0.82;
    }

    // Check if insect is inside foliage (hiding canopy)
    let inFoliage = false;
    s.foliage.forEach(f => {
      const dSq = (ins.x - f.x) ** 2 + (ins.y - f.y) ** 2;
      if (dSq < f.radius * f.radius) {
        inFoliage = true;
      }
    });
    ins.inFoliage = inFoliage;

    // Obstacle collision resolution (solid rocks/stumps)
    s.obstacles.forEach(o => {
      const dx = ins.x - o.x;
      const dy = ins.y - o.y;
      const distSq = dx * dx + dy * dy;
      const minDistance = o.radius + (ins.type === SwarmType.QUEEN ? 15 : 8);
      if (distSq < minDistance * minDistance) {
        const dist = Math.sqrt(distSq) || 1;
        const overlap = minDistance - dist;
        ins.x += (dx / dist) * overlap;
        ins.y += (dy / dist) * overlap;
        ins.vx = (ins.vx + (dx / dist) * 0.8) * 0.5;
        ins.vy = (ins.vy + (dy / dist) * 0.8) * 0.5;
      }
    });

    // Destructible QR Code Wall collision resolution
    if (s.qrGrid) {
      resolveWallCollisions(ins, ins.type === SwarmType.QUEEN ? 24 : 9, s.qrGrid);
      checkCrateContact(s, ins, ins.type === SwarmType.QUEEN ? 24 : 9, onQueenHp);
    }

    // Prevent flies out of large forest boundaries with elastic bounce
    const padding = 25;
    if (ins.x < padding) { ins.x = padding; ins.vx *= -0.5; }
    if (ins.x > SIM_WIDTH - padding) { ins.x = SIM_WIDTH - padding; ins.vx *= -0.5; }
    if (ins.y < padding) { ins.y = padding; ins.vy *= -0.5; }
    if (ins.y > SIM_HEIGHT - padding) { ins.y = SIM_HEIGHT - padding; ins.vy *= -0.5; }

    // Update orientation angle
    if (Math.abs(ins.vx) > 0.1 || Math.abs(ins.vy) > 0.1) {
      ins.angle = Math.atan2(ins.vy, ins.vx);
    }
  });
}

// Enemy spawning and movement animations are extracted to './physics/enemySpawning.ts'


/**
 * 5. AUTO SHOOT FROM ALLIES AT ENEMIES IN RANGE
 */
export function updateAlliesShooting(s: GameState, upgrades: Upgrades) {
  let enemyGrid = (s as any)._enemyGrid as SpatialHashGrid | undefined;
  if (!enemyGrid) {
    enemyGrid = new SpatialHashGrid(100);
    s.enemies.forEach(ene => {
      enemyGrid!.insert({
        id: ene.id,
        x: ene.x,
        y: ene.y,
        radius: ene.size / 2,
        team: 'enemies',
        ref: ene
      });
    });
    (s as any)._enemyGrid = enemyGrid;
  }

  s.insects.forEach(ins => {
    const statsProfile = SWARM_PROFILES[ins.type];

    // Retrieve unit specific dynamic upgrade tiers
    let upgradeDmgLvl = 0;
    let upgradeSpeedLvl = 0;
    let upgradeRangeLvl = 0;

    if (ins.type === SwarmType.QUEEN) {
      upgradeDmgLvl = upgrades.general?.queenAttack ?? 0;
      upgradeSpeedLvl = upgrades.general?.queenAttack ?? 0;
      upgradeRangeLvl = 0;
    } else {
      const u = upgrades[ins.type];
      if (u) {
        upgradeDmgLvl = u.damage;
        upgradeSpeedLvl = u.cooldown;
        upgradeRangeLvl = u.range;
      }
    }

    const fireRate = statsProfile.weapon.cooldown / (1 + upgradeSpeedLvl * 0.18);
    const actualFireRate = ins.type === SwarmType.GRENADE ? 180 : fireRate;
    const nowMs = performance.now();

    if (nowMs - ins.lastShotTime > actualFireRate) {
      // Find closest enemy in range
      let bestTarget: Enemy | null = null;
      let closestDist = Infinity;
      const baseRange = ins.type === SwarmType.GRENADE ? 130 : statsProfile.weapon.range;
      const maxRange = baseRange * (1 + upgradeRangeLvl * 0.12);

      const nearby = enemyGrid!.queryNearby(ins.x, ins.y, maxRange, 'enemies');
      nearby.forEach(ent => {
        const ene = ent.ref as Enemy;
        const dSq = (ene.x - ins.x) ** 2 + (ene.y - ins.y) ** 2;
        if (dSq < maxRange * maxRange && dSq < closestDist) {
          closestDist = dSq;
          bestTarget = ene;
        }
      });

      if (bestTarget) {
        ins.lastShotTime = nowMs;
        const dx = (bestTarget as Enemy).x - ins.x;
        const dy = (bestTarget as Enemy).y - ins.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const bulletSpeed = statsProfile.weapon.speed;

        const parasiticideLvl = upgrades.ether?.parasiticide ?? 0;
        const etherDmgMult = 1 + parasiticideLvl * 0.40;
        const baseDmg = statsProfile.weapon.damage * (1 + upgradeDmgLvl * 0.25) * etherDmgMult;

        if (ins.type === SwarmType.SHOTGUN) {
          gameAudio.playShotgun();
          const spreadAngleCount = statsProfile.weapon.bulletCount;
          const shootAngle = Math.atan2(dy, dx);
          for (let sc = 0; sc < spreadAngleCount; sc++) {
            const driftAngle = shootAngle + (sc - (spreadAngleCount - 1) / 2) * 0.16;
            s.projectiles.push({
              id: `proj-${Date.now()}-${sc}-${Math.random()}`,
              x: ins.x,
              y: ins.y,
              vx: Math.cos(driftAngle) * bulletSpeed,
              vy: Math.sin(driftAngle) * bulletSpeed,
              damage: Math.round(baseDmg * 0.82),
              color: '#f97316',
              size: 4.5,
              isEnemy: false,
              knockback: 8.5,
              splashRadius: 0,
              type: SwarmType.SHOTGUN,
              lvl: upgradeDmgLvl,
              startX: ins.x,
              startY: ins.y,
              maxRange: maxRange,
            });
          }
        } else if (ins.type === SwarmType.GRENADE) {
          // GRENADE (Spore Bomber) has been redesigned to use an awesome piercing FLAMETHROWER!
          if (Math.random() < 0.25) {
            gameAudio.playLaunchSpore();
          }
          const shootAngle = Math.atan2(dy, dx);
          
          // Spray out 2 overlapping fire plumes in a cone of flames
          for (let tc = 0; tc < 2; tc++) {
            const angleDrift = (Math.random() - 0.5) * 0.32;
            const sprayAngle = shootAngle + angleDrift;
            const spraySpeed = 4.0 + Math.random() * 2.2;
            const flameDmg = Math.round((baseDmg * 0.14));

            s.projectiles.push({
              id: `proj-${Date.now()}-${tc}-${Math.random()}`,
              x: ins.x,
              y: ins.y,
              vx: Math.cos(sprayAngle) * spraySpeed,
              vy: Math.sin(sprayAngle) * spraySpeed,
              damage: flameDmg,
              color: '#f97316',
              size: 4.5,
              isEnemy: false,
              knockback: 0.6,
              splashRadius: 0,
              type: SwarmType.GRENADE,
              pierceCount: 99, // Pierces all enemies!
              life: 0,
              maxLife: 18 + Math.random() * 8, // Short range / short lifetimer
              lvl: upgradeDmgLvl,
              startX: ins.x,
              startY: ins.y,
              maxRange: maxRange,
            } as any);
          }

          // Thermal spark particles at nozzle mouth
          for (let pi = 0; pi < 2; pi++) {
            s.particles.push({
              x: ins.x,
              y: ins.y,
              vx: Math.cos(shootAngle) * 2.0 + (Math.random() - 0.5) * 1.5,
              vy: Math.sin(shootAngle) * 2.0 + (Math.random() - 0.5) * 1.5,
              life: 0,
              maxLife: 15,
              size: 1.8 + Math.random() * 1.5,
              color: '#ef4444',
              alpha: 0.8,
            });
          }
        } else if (ins.type === SwarmType.SNIPER) {
          gameAudio.playSniper();
          s.projectiles.push({
            id: `proj-${Date.now()}-${Math.random()}`,
            x: ins.x,
            y: ins.y,
            vx: (dx / dist) * bulletSpeed,
            vy: (dy / dist) * bulletSpeed,
            damage: Math.round(baseDmg),
            color: '#fef08a',
            size: 4,
            isEnemy: false,
            knockback: 4,
            splashRadius: 0,
            type: SwarmType.SNIPER,
            pierceCount: 3, // SNIPER pierces up to 3 targets!
            hitEnemies: [],
            lvl: upgradeDmgLvl,
            startX: ins.x,
            startY: ins.y,
            maxRange: maxRange,
          });
          // Smoke tracers trail
          for (let smokeIndex = 0; smokeIndex < 8; smokeIndex++) {
            const ratio = smokeIndex / 8;
            s.particles.push({
              x: ins.x + dx * ratio * 0.2,
              y: ins.y + dy * ratio * 0.2,
              vx: (Math.random() - 0.5) * 0.4,
              vy: (Math.random() - 0.5) * 0.4,
              life: 0,
              maxLife: 15,
              size: 1.5,
              color: '#eab308',
              alpha: 0.6,
            });
          }
        } else {
          gameAudio.playPeck();
          s.projectiles.push({
            id: `proj-${Date.now()}-${Math.random()}`,
            x: ins.x,
            y: ins.y,
            vx: (dx / dist) * bulletSpeed,
            vy: (dy / dist) * bulletSpeed,
            damage: Math.round(baseDmg),
            color: ins.type === SwarmType.QUEEN ? '#10b981' : '#22d3ee',
            size: 5,
            isEnemy: false,
            knockback: 2,
            splashRadius: 0,
            type: ins.type,
            lvl: upgradeDmgLvl,
            startX: ins.x,
            startY: ins.y,
            maxRange: maxRange,
          });
        }
      }
    }
  });
}

/**
 * 6. PROCESS PROJECTILES & COLLISIONS
 */
export function updateProjectiles(
  s: GameState,
  upgrades: Upgrades,
  SIM_WIDTH: number,
  SIM_HEIGHT: number,
  onQueenHp: (hp: number, maxHp: number) => void,
  triggerSplosion: (x: number, y: number, radius: number) => void
) {
  let enemyGrid = (s as any)._enemyGrid as SpatialHashGrid | undefined;
  if (!enemyGrid) {
    enemyGrid = new SpatialHashGrid(100);
    s.enemies.forEach(ene => {
      enemyGrid!.insert({
        id: ene.id,
        x: ene.x,
        y: ene.y,
        radius: ene.size / 2,
        team: 'enemies',
        ref: ene
      });
    });
    (s as any)._enemyGrid = enemyGrid;
  }

  // Cap max active projectiles at once to protect rendering engine and performance
  if (s.projectiles.length > 180) {
    s.projectiles = s.projectiles.slice(-180);
  }

  const activeProjectiles: Projectile[] = [];

  s.projectiles.forEach(proj => {
    if (proj.type === SwarmType.GRENADE) {
      const pCast = proj as any;
      pCast.life = (pCast.life ?? 0) + 1;
      const maxL = pCast.maxLife ?? 25;
      
      // Expand size dynamically so the flamethrower feels like a widening jet cone
      proj.size = 4.5 + (pCast.life / maxL) * 16.0;
      
      // Morph colors based on life elapsed (yellow -> orange -> red -> gas violet)
      const progress = pCast.life / maxL;
      if (progress < 0.22) {
        proj.color = '#fef08a'; // bright yellow flame muzzle
      } else if (progress < 0.55) {
        proj.color = '#f97316'; // orange flame
      } else if (progress < 0.8) {
        proj.color = '#ef4444'; // deep ember red
      } else {
        proj.color = '#c084fc'; // purple gaseous ash cloud
      }

      // Trail cute small embers at random offsets
      if (Math.random() < 0.35) {
        s.particles.push({
          x: proj.x + (Math.random() - 0.5) * proj.size,
          y: proj.y + (Math.random() - 0.5) * proj.size,
          vx: proj.vx * 0.15 + (Math.random() - 0.5) * 0.4,
          vy: proj.vy * 0.15 + (Math.random() - 0.5) * 0.4,
          life: 0,
          maxLife: 15 + Math.random() * 8,
          size: 1.5 + Math.random() * 2.0,
          color: Math.random() < 0.6 ? '#f97316' : '#c084fc',
          alpha: 0.75,
        });
      }

      // If its life timer is up, destroy it immediately
      if (pCast.life >= maxL) {
        return;
      }
    }

    proj.x += proj.vx;
    proj.y += proj.vy;

    // Range boundary limit (fizzles and dissipates)
    if (proj.startX !== undefined && proj.startY !== undefined && proj.maxRange !== undefined) {
      const distSq = (proj.x - proj.startX) ** 2 + (proj.y - proj.startY) ** 2;
      if (distSq > proj.maxRange * proj.maxRange) {
        return;
      }
    }

    // Map borders check
    if (proj.x < 0 || proj.x > SIM_WIDTH || proj.y < 0 || proj.y > SIM_HEIGHT) {
      return;
    }

    let destroyed = false;

    // Destructible QR Code Wall collisions for projectiles
    if (s.qrGrid) {
      const colComp = Math.floor(proj.x / s.qrGrid.cellSize);
      const rowComp = Math.floor(proj.y / s.qrGrid.cellSize);
      if (colComp >= 0 && colComp < s.qrGrid.cols && rowComp >= 0 && rowComp < s.qrGrid.rows) {
        const cellIdx = rowComp * s.qrGrid.cols + colComp;
        const gridVal = s.qrGrid.grid[cellIdx];
        if (gridVal === 1 || gridVal === 4 || gridVal === 5 || gridVal === 6) { // Wall, Special, TNT, Nitro block
          destroyed = true;

          // Deduct Wall health
          const blockDmg = proj.damage * (proj.splashRadius > 0 ? 1.5 : 1.0);
          damageWallCell(s, cellIdx, blockDmg, proj.x, proj.y, !proj.isEnemy);

          // bullet puff marks
          for (let pi = 0; pi < 3; pi++) {
            const tempAngle = Math.random() * Math.PI * 2;
            s.particles.push({
              x: proj.x,
              y: proj.y,
              vx: Math.cos(tempAngle) * 1.5,
              vy: Math.sin(tempAngle) * 1.5,
              life: 0,
              maxLife: 15,
              size: 1.5,
              color: '#374151',
              alpha: 0.7,
            });
          }
        }
      }
    }

    // Solid obstacles collides
    s.obstacles.forEach(o => {
      if (destroyed) return;
      const dx = proj.x - o.x;
      const dy = proj.y - o.y;
      const distSq = dx * dx + dy * dy;
      const collDist = o.radius + proj.size;
      if (distSq < collDist * collDist) {
        destroyed = true;
        // bullet impact shards
        for (let pi = 0; pi < 4; pi++) {
          const tempAngle = Math.random() * Math.PI * 2;
          s.particles.push({
            x: proj.x,
            y: proj.y,
            vx: Math.cos(tempAngle) * 1.5,
            vy: Math.sin(tempAngle) * 1.5,
            life: 0,
            maxLife: 15,
            size: 1.5,
            color: '#556655',
            alpha: 0.7,
          });
        }
      }
    });

    if (proj.isEnemy) {
      // Hits allies or queen (prioritse l'équipe défensive d'abord pour intercepter et faire bouclier devant la Reine)
      const sortedInsects = [...s.insects].sort((a, b) => {
        const aIsQueen = a.type === SwarmType.QUEEN ? 1 : 0;
        const bIsQueen = b.type === SwarmType.QUEEN ? 1 : 0;
        return aIsQueen - bIsQueen; // non-queens first
      });

      sortedInsects.forEach(ins => {
        if (destroyed) return;
        const hitLimit = proj.size + (ins.type === SwarmType.QUEEN ? 32 : 10);
        const dSq = (ins.x - proj.x) ** 2 + (ins.y - proj.y) ** 2;

        if (dSq < hitLimit * hitLimit) {
          destroyed = true;

          let finalD = proj.damage;
          const armorFactor = ins.type === SwarmType.QUEEN 
            ? Math.min(0.75, (upgrades.general?.queenHp ?? 0) * 0.05)
            : Math.min(0.75, (upgrades[ins.type]?.hp ?? 0) * 0.04);
          const etherShieldLevel = upgrades.ether?.shield ?? 0;
          const etherReduction = 1 - Math.min(0.75, etherShieldLevel * 0.25);
          finalD = Math.max(1, Math.round(finalD * (1 - armorFactor) * etherReduction));

          if (ins.type === SwarmType.QUEEN) {
            s.queenHp -= finalD;
            ins.flashTimer = 0.25;
            onQueenHp(s.queenHp, s.queenMaxHp);
            spawnFloatingText(s, ins.x, ins.y, `-${finalD}`, '#f43f5e', 14);
            logUnitDamage(s, SwarmType.QUEEN, finalD, 'PROJECTILE');
          } else {
            ins.hp -= finalD;
            ins.flashTimer = 0.25;
            spawnFloatingText(s, ins.x, ins.y, `-${finalD}`, '#f97316', 10);
            logUnitDamage(s, ins.type, finalD, 'PROJECTILE');
            if (ins.hp <= 0) {
              s.insects = s.insects.filter(item => item.id !== ins.id);
              for (let k = 0; k < 12; k++) {
                s.particles.push({
                  x: ins.x,
                  y: ins.y,
                  vx: (Math.random() - 0.5) * 3,
                  vy: (Math.random() - 0.5) * 3,
                  life: 0,
                  maxLife: 25,
                  size: 2,
                  color: SWARM_PROFILES[ins.type].color,
                  alpha: 0.8,
                });
              }
            }
          }

          for (let k = 0; k < 4; k++) {
            s.particles.push({
              x: proj.x,
              y: proj.y,
              vx: s.particles.length % 2 === 0 ? 1 : -1,
              vy: -1.5,
              life: 0,
              maxLife: 15,
              size: 2,
              color: '#ef4444',
              alpha: 0.9,
            });
          }
        }
      });
    } else {
      // Hits enemies
      const nearby = enemyGrid!.queryNearby(proj.x, proj.y, proj.size + 15, 'enemies');
      nearby.forEach(ent => {
        if (destroyed) return;
        const ene = ent.ref as Enemy;
        const dSq = (ene.x - proj.x) ** 2 + (ene.y - proj.y) ** 2;
        const hitDistance = (ene.size / 2) + proj.size;

        if (dSq < hitDistance * hitDistance) {
          // If piercing (Sniper logic or GRENADE flamethrower)
          if (proj.type === SwarmType.SNIPER || proj.type === SwarmType.GRENADE) {
            if (!proj.hitEnemies) proj.hitEnemies = [];
            if (proj.hitEnemies.includes(ene.id)) {
              return; // Already hit this specific enemy, skip
            }
            proj.hitEnemies.push(ene.id);

            // Deal pierce damage
            ene.hp -= proj.damage;
            ene.flashTimer = 0.12;
            spawnFloatingText(s, ene.x, ene.y, `${Math.round(proj.damage)}`, '#ffeedd', 8);
            const angle = Math.atan2(proj.vy, proj.vx);
            ene.knockbackX = (ene.knockbackX ?? 0) + Math.cos(angle) * proj.knockback;
            ene.knockbackY = (ene.knockbackY ?? 0) + Math.sin(angle) * proj.knockback;

            // Apply burn timer if flame
            if (proj.type === SwarmType.GRENADE) {
              ene.burnTimer = 3.0; // Sets enemy on fire!
            }

            // Reduce pierce count
            proj.pierceCount = (proj.pierceCount ?? 1) - 1;
            if ((proj.pierceCount ?? 0) <= 0) {
              destroyed = true;
            }
          } else {
            destroyed = true;

            if (proj.type === SwarmType.SHOTGUN) {
              // Apply corrosive toxic acid melt timer!
              ene.acidTimer = 4.0;
            }

            if (proj.splashRadius > 0) {
              triggerSplosion(proj.x, proj.y, proj.splashRadius);
              s.enemies.forEach(targetEne => {
                const splashDistSq = (targetEne.x - proj.x) ** 2 + (targetEne.y - proj.y) ** 2;
                if (splashDistSq < (proj.splashRadius) ** 2) {
                  const splashDist = Math.sqrt(splashDistSq) || 1;
                  const factor = 1 - (splashDist / proj.splashRadius) * 0.3;
                  const finalD = Math.round(proj.damage * factor);
                  targetEne.hp -= finalD;
                  targetEne.flashTimer = 0.12;
                  spawnFloatingText(s, targetEne.x, targetEne.y, `${finalD}`, '#fca5a5', 8);

                  const pX = (targetEne.x - proj.x) / splashDist;
                  const pY = (targetEne.y - proj.y) / splashDist;
                  targetEne.knockbackX = (targetEne.knockbackX ?? 0) + pX * 4;
                  targetEne.knockbackY = (targetEne.knockbackY ?? 0) + pY * 4;
                }
              });
            } else {
              ene.hp -= proj.damage;
              ene.flashTimer = 0.12;
              spawnFloatingText(s, ene.x, ene.y, `${Math.round(proj.damage)}`, '#ffeedd', 8);
              const angle = Math.atan2(proj.vy, proj.vx);
              ene.knockbackX = (ene.knockbackX ?? 0) + Math.cos(angle) * proj.knockback;
              ene.knockbackY = (ene.knockbackY ?? 0) + Math.sin(angle) * proj.knockback;
            }
          }

          const splatColor = ene.type === EnemyType.SPITTER ? '#4ade80' : '#b91c1c';
          for (let m = 0; m < 5; m++) {
            s.particles.push({
              x: proj.x,
              y: proj.y,
              vx: (Math.random() - 0.5) * 4 + (proj.vx * 0.1),
              vy: (Math.random() - 0.5) * 4 + (proj.vy * 0.1),
              life: 0,
              maxLife: 15 + Math.random() * 15,
              size: 1.5 + Math.random() * 2,
              color: splatColor,
              alpha: 0.9,
            });
          }

          if (ene.hp <= 0) {
            s.enemiesKilled++;
            const scoreGained = (ene.type === EnemyType.LOCUST ? 150 : 25) * s.waveValue;
            s.score += scoreGained;
            
            // Randomly (approx 1.5% chance), spawns an HP drop that heals the collecting unit's squad by 20% max HP
            const isHealDrop = Math.random() < 0.015;
            
            s.dnaPoints.push({
              id: `dna-${Date.now()}-${Math.random()}`,
              x: ene.x,
              y: ene.y,
              value: isHealDrop ? 1 : ene.rewardDna, // value 1 ensures it persists until consumed, but doesn't feed extra DNA
              magnetized: false,
              isHealDrop,
            });
            spawnFloatingText(s, ene.x, ene.y - 12, `+${scoreGained} PTS`, '#34d399', 9);
            if (isHealDrop) {
              spawnFloatingText(s, ene.x, ene.y, `💚 SOIN ESCUAD !`, '#10b981', 11);
            } else {
              spawnFloatingText(s, ene.x, ene.y, `+${ene.rewardDna} 🧬`, '#fbbf24', 11);
            }

            const partCount = ene.type === EnemyType.LOCUST ? 30 : 8;
            for (let m = 0; m < partCount; m++) {
              const a = Math.random() * Math.PI * 2;
              const sp = 0.5 + Math.random() * 3.5;
              s.particles.push({
                x: ene.x,
                y: ene.y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                life: 0,
                maxLife: 30 + Math.random() * 30,
                size: 2 + Math.random() * 3,
                color: splatColor,
                alpha: 0.9,
              });
            }

            s.combatLogs.push({ text: `+${ene.rewardDna} DNA COLLECTED`, tint: '#f59e0b', timer: 45 });
          }
        }
      });
    }

    if (!destroyed) {
      activeProjectiles.push(proj);
    }
  });

  s.projectiles = activeProjectiles;
  s.enemies = s.enemies.filter(e => e.hp > 0);
}

/**
 * 7. MAGNETIZE & ACQUIRE DNA POINTS
 */
export function updateDnaCollection(
  s: GameState, 
  dt: number, 
  onQueenHp: (hp: number, max: number) => void,
  upgrades?: Upgrades
) {
  const magnetLvl = upgrades?.ether?.magnet ?? 0;
  const magnetRange = 140 * (1 + magnetLvl * 3.0); // Quadruples the magnet gravity range per level (+300%)!
  const reachRange = 25;

  s.dnaPoints.forEach(pt => {
    let nearestDistSq = Infinity;
    let nearestAll: Insect | null = null;

    s.insects.forEach(ins => {
      const dSq = (ins.x - pt.x) ** 2 + (ins.y - pt.y) ** 2;
      if (dSq < nearestDistSq) {
        nearestDistSq = dSq;
        nearestAll = ins;
      }
    });

    if (nearestAll) {
      const dist = Math.sqrt(nearestDistSq);
      if (dist < magnetRange) {
        pt.magnetized = true;
        const pull = (1.5 - dist / magnetRange) * 5;
        const dx = (nearestAll as Insect).x - pt.x;
        const dy = (nearestAll as Insect).y - pt.y;
        pt.x += (dx / dist) * pull;
        pt.y += (dy / dist) * pull;
      }

      if (dist < reachRange) {
        if (pt.isHealDrop) {
          gameAudio.playSquadHealCollected();
          const squadType = nearestAll.type;
          if (squadType === SwarmType.QUEEN) {
            const healAmt = Math.round(s.queenMaxHp * 0.20);
            s.queenHp = Math.min(s.queenMaxHp, s.queenHp + healAmt);
            onQueenHp(s.queenHp, s.queenMaxHp);
            spawnFloatingText(s, pt.x, pt.y, `REINE +20% HP! 💚`, '#10b981', 13);
          } else {
            let healCount = 0;
            s.insects.forEach(ins => {
              if (ins.type === squadType) {
                const oldHp = ins.hp;
                ins.hp = Math.min(ins.maxHp, ins.hp + Math.round(ins.maxHp * 0.20));
                if (ins.hp > oldHp) {
                  healCount++;
                  ins.healFeedbackTimer = 1.0;
                }
              }
            });
            const squadNames: Record<SwarmType, string> = {
              [SwarmType.QUEEN]: 'REINE',
              [SwarmType.SMG]: 'DARDEURS',
              [SwarmType.SHOTGUN]: 'SCARABÉES',
              [SwarmType.SNIPER]: 'MANTES',
              [SwarmType.GRENADE]: 'SPORES',
            };
            const squadName = squadNames[squadType] || 'UNITÉS';
            spawnFloatingText(s, pt.x, pt.y, `${squadName} +20% HP! 💚`, '#10b981', 13);
          }
        } else if ((pt as any).isEtherCrystal) {
          gameAudio.playSquadHealCollected();
          s.etherCrystals = (s.etherCrystals ?? 0) + pt.value;
          spawnFloatingText(s, pt.x, pt.y, `+${pt.value} ÉTHER 🔮`, '#d946ef', 14);
          
          const isFr = (s as any).language === 'FR';
          const text = isFr
            ? `🔮 [MUTATION] Cristal d'éther collecté : +${pt.value} ÉTHER !`
            : `🔮 [EVOLUTION] Ether crystal harvested: +${pt.value} ETHER!`;
          s.combatLogs.push({ text, tint: '#d946ef', timer: 140 });
          if (s.combatLogs.length > 50) {
            s.combatLogs.shift();
          }
        } else {
          const dnaBonusLvl = upgrades?.ether?.dnaBonus ?? 0;
          const multi = 1 + dnaBonusLvl * 0.40;
          const earnedDna = Math.round(pt.value * multi);
          spawnFloatingText(s, pt.x, pt.y, `+${earnedDna} 🧬`, '#fbbf24', 11);
          s.dnaValue += earnedDna;
        }

        const isEC = !!(pt as any).isEtherCrystal;
        const particleColor = pt.isHealDrop ? '#10b981' : (isEC ? '#e879f9' : '#fbbf24');
        const particleSize = pt.isHealDrop ? 2.8 : (isEC ? 2.2 : 1.5);
        const particleCount = pt.isHealDrop ? 10 : (isEC ? 9 : 5);

        for (let m = 0; m < particleCount; m++) {
          s.particles.push({
            x: pt.x,
            y: pt.y,
            vx: (Math.random() - 0.5) * 3.5,
            vy: (Math.random() - 0.5) * 3.5,
            life: 0,
            maxLife: pt.isHealDrop ? 26 : 20,
            size: particleSize,
            color: particleColor,
            alpha: 0.95,
          });
        }
        pt.value = 0; // collector tag
      }
    }
  });

  s.dnaPoints = s.dnaPoints.filter(p => p.value > 0);
}

/**
 * 8. UPDATE PARTICLES & LOG TIMERS
 */
export function updateParticlesAndLogs(s: GameState) {
  // Cap max active particles and floating texts to guarantee excellent performance
  const maxPart = performanceConfig.isPerformanceMode() ? 100 : 250;
  if (s.particles.length > maxPart) {
    s.particles = s.particles.slice(-maxPart);
  }

  s.particles.forEach(p => {
    p.life++;
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.alpha = 1 - p.life / p.maxLife;
  });
  s.particles = s.particles.filter(p => p.life < p.maxLife);

  if (!s.shockwaves) {
    s.shockwaves = [];
  }
  s.shockwaves.forEach(sw => {
    sw.life++;
    // Linear expand: radius grows up to maxRadius
    sw.radius = (sw.life / sw.maxLife) * sw.maxRadius;
  });
  s.shockwaves = s.shockwaves.filter(sw => sw.life < sw.maxLife);

  if (!s.floatingTexts) {
    s.floatingTexts = [];
  }
  const maxTexts = performanceConfig.isPerformanceMode() ? 12 : 30;
  if (s.floatingTexts.length > maxTexts) {
    s.floatingTexts = s.floatingTexts.slice(-maxTexts);
  }
  s.floatingTexts.forEach(t => {
    t.life++;
    t.y += t.vy;
    t.vy *= 0.94;
  });
  s.floatingTexts = s.floatingTexts.filter(t => t.life < t.maxLife);

  s.combatLogs.forEach(c => {
    c.timer--;
  });
  s.combatLogs = s.combatLogs.filter(c => c.timer > 0);
}

/**
 * 9. DYNAMIC CAMERA TRACKING AND PANNING
 */
export function updateCameraTracking(
  s: GameState,
  selectedSwarm: SwarmType | 'ALL',
  VIEW_WIDTH: number,
  VIEW_HEIGHT: number,
  SIM_WIDTH: number,
  SIM_HEIGHT: number,
  zoomVal: number = 1.0
) {
  let targetCamX = 250;
  let targetCamY = 250;

  if (s.insects.length > 0) {
    if (selectedSwarm && selectedSwarm !== 'ALL') {
      const tgt = s.targets[selectedSwarm];
      if (tgt) {
        targetCamX = tgt.x;
        targetCamY = tgt.y;
      }
    } else if (selectedSwarm === 'ALL') {
      const smg = s.targets[SwarmType.SMG];
      const sht = s.targets[SwarmType.SHOTGUN];
      const snp = s.targets[SwarmType.SNIPER];
      const grn = s.targets[SwarmType.GRENADE];
      if (smg && sht && snp && grn) {
        targetCamX = (smg.x + sht.x + snp.x + grn.x) / 4;
        targetCamY = (smg.y + sht.y + snp.y + grn.y) / 4;
      }
    } else {
      const q = s.insects.find(i => i.type === SwarmType.QUEEN);
      if (q) {
        targetCamX = q.x;
        targetCamY = q.y;
      }
    }
  }

  s.cameraX += (targetCamX - s.cameraX) * 0.05;
  s.cameraY += (targetCamY - s.cameraY) * 0.05;

  const halfWV_zoomed = VIEW_WIDTH / (2 * zoomVal);
  const halfHV_zoomed = VIEW_HEIGHT / (2 * zoomVal);

  if (halfWV_zoomed * 2 >= SIM_WIDTH) {
    s.cameraX = SIM_WIDTH / 2;
  } else {
    s.cameraX = Math.max(halfWV_zoomed, Math.min(SIM_WIDTH - halfWV_zoomed, s.cameraX));
  }

  if (halfHV_zoomed * 2 >= SIM_HEIGHT) {
    s.cameraY = SIM_HEIGHT / 2;
  } else {
    s.cameraY = Math.max(halfHV_zoomed, Math.min(SIM_HEIGHT - halfHV_zoomed, s.cameraY));
  }
}



// Wall collision resolution is imported and exported from './physics/collisions.ts'


/**
 * 12. TICK AND UPDATE ACTIVE BIOLOGICAL BOMBS AND FIERY LINGERING PATCHES
 */
export function updateBombsAndFires(
  s: GameState,
  dt: number,
  upgrades: Upgrades,
  onQueenHp: (hp: number, maxHp: number) => void
) {
  // Check active GRENADE bomb mission target queue and deploy them sequentially on arrival
  const missionCast = s as any;
  if (missionCast.grenadeBombMissions && Array.isArray(missionCast.grenadeBombMissions) && missionCast.grenadeBombMissions.length > 0) {
    const mission = missionCast.grenadeBombMissions[0];
    const grenades = s.insects.filter(i => i.type === SwarmType.GRENADE);
    if (grenades.length > 0) {
      // Continuously guide the grenades to the current first mission in the queue
      s.targets[SwarmType.GRENADE] = { x: mission.x, y: mission.y };

      let sumX = 0, sumY = 0;
      grenades.forEach(g => { sumX += g.x; sumY += g.y; });
      const avgX = sumX / grenades.length;
      const avgY = sumY / grenades.length;

      const dist = Math.sqrt((avgX - mission.x) ** 2 + (avgY - mission.y) ** 2);
      if (dist <= 55) {
        const maxBombs = 3 + (upgrades[SwarmType.GRENADE]?.extraBombs ?? 0);
        if (s.fungalBombs.length < maxBombs) {
          gameAudio.playBombPlaced();
          s.fungalBombs.push({
            id: `bomb-${Date.now()}-${Math.random()}`,
            x: mission.x,
            y: mission.y,
            timer: 3.8, // Explodes in 3.8s (give spores a bit more time to retreat while keeping the risk high!)
            maxTimer: 3.8,
            radius: SWARM_PROFILES[SwarmType.GRENADE].weapon.splashRadius * (1 + (upgrades[SwarmType.GRENADE]?.explosionRadius ?? 0) * 0.15),
            damage: SWARM_PROFILES[SwarmType.GRENADE].weapon.damage * 1.7,
            isEnemy: false,
          });

          s.combatLogs.push({
            text: `💣 SPORE BOMBE PLANTÉE À [${Math.round(mission.x)}, ${Math.round(mission.y)}] !`,
            tint: '#c084fc',
            timer: 130
          });

          for (let p = 0; p < 14; p++) {
            const a = (p / 14) * Math.PI * 2;
            s.particles.push({
              x: mission.x,
              y: mission.y,
              vx: Math.cos(a) * 1.8,
              vy: Math.sin(a) * 1.8,
              life: 0,
              maxLife: 22,
              size: 2.2,
              color: '#c084fc',
              alpha: 0.9,
            });
          }
        } else {
          s.combatLogs.push({
            text: "⚠️ MUNITIONS SPORES ÉPUISÉES (ATTENDRE EXPLO EN COURS)",
            tint: '#f43f5e',
            timer: 100
          });
        }

        // Shift the completed mission out of the queue
        missionCast.grenadeBombMissions.shift();

        // If another mission exists, instantly target it, otherwise force retreat
        if (missionCast.grenadeBombMissions.length > 0) {
          const nextMission = missionCast.grenadeBombMissions[0];
          s.targets[SwarmType.GRENADE] = { x: nextMission.x, y: nextMission.y };
        } else {
          const queen = s.insects.find(i => i.type === SwarmType.QUEEN);
          if (queen) {
            s.targets[SwarmType.GRENADE] = { x: queen.x, y: queen.y };
          }
        }
      }
    } else {
      missionCast.grenadeBombMissions = [];
    }
  }

  // Update TNT active countdown fuses
  const castS = s as any;
  if (castS.tntFuses && Array.isArray(castS.tntFuses)) {
    const fusesToTick = [...castS.tntFuses];
    for (let f = fusesToTick.length - 1; f >= 0; f--) {
      const fuse = fusesToTick[f];
      fuse.timer -= dt;

      // Spawn subtle yellow spark visual cue to show counting activity
      if (Math.random() < 0.18 && s.particles) {
        s.particles.push({
          x: fuse.x + (Math.random() - 0.5) * 14,
          y: fuse.y + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -Math.random() * 1.5 - 0.5,
          life: 0,
          maxLife: 15,
          size: 1.5,
          color: '#facc15',
          alpha: 0.85,
        });
      }

      if (fuse.timer <= 0) {
        // Remove from the fuses collection
        castS.tntFuses = castS.tntFuses.filter((item: any) => item.idx !== fuse.idx);

        // Remove block and detonate
        if (s.qrGrid && s.qrGrid.grid[fuse.idx] === 5) {
          s.qrGrid.grid[fuse.idx] = 0;
          triggerLabyrinthExplosion(s, fuse.x, fuse.y, 175, 410, false, onQueenHp);
        }
      }
    }
  }

  // a. Simulate layed Fungal Fuses
  const activeBombs: FungalBomb[] = [];
  s.fungalBombs.forEach(bomb => {
    bomb.timer -= dt;
    if (bomb.timer <= 0) {
      // Detonate mine!
      const speedFactor = bomb.radius / 90;
      gameAudio.playExplosion(speedFactor);

      // Create expanding shockwave showing the precise upgraded explosion radius
      if (!s.shockwaves) {
        s.shockwaves = [];
      }
      s.shockwaves.push({
        x: bomb.x,
        y: bomb.y,
        radius: 0,
        maxRadius: bomb.radius,
        life: 0,
        maxLife: 26,
        color: '#a855f7',
      });

      // Visual flare particles - scale count, speed, and size beautifully based on the bomb's actual upgraded radius!
      const primaryCount = Math.round(28 * speedFactor);
      
      // 1. Purple fungal shockwave/matter particles
      for (let c = 0; c < primaryCount; c++) {
        const angle = (c / primaryCount) * Math.PI * 2;
        const speed = (2.0 + Math.random() * 5.5) * speedFactor;
        s.particles.push({
          x: bomb.x,
          y: bomb.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 20 + Math.random() * 15,
          size: (2.8 + Math.random() * 4) * Math.max(0.8, speedFactor),
          color: '#a855f7', // Fungal energetic purple
          alpha: 0.95,
        });
      }

      // 2. Extra orange and yellow blast/flame particles representing intense thermal release
      const flameCount = Math.round(18 * speedFactor);
      for (let c = 0; c < flameCount; c++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.5 + Math.random() * 4.5) * speedFactor;
        s.particles.push({
          x: bomb.x,
          y: bomb.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 15 + Math.random() * 12,
          size: (2.0 + Math.random() * 3.5) * Math.max(0.8, speedFactor),
          color: Math.random() > 0.4 ? '#f97316' : '#facc15', // Orange / Yellow fire sparks
          alpha: 0.9,
        });
      }

      // Damage crawler enemies in radius
      s.shakeIntensity = 20 * speedFactor;

      s.enemies.forEach(ene => {
        const dx = ene.x - bomb.x;
        const dy = ene.y - bomb.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bomb.radius * bomb.radius) {
          const dist = Math.sqrt(dSq) || 1;
          const factor = 1 - (dist / bomb.radius) * 0.35;
          const dmg = Math.round(bomb.damage * factor);
          ene.hp -= dmg;
          ene.flashTimer = 0.12;

          // Spawn punchy bold damage floating text
          spawnFloatingText(s, ene.x, ene.y, `${dmg}💥`, '#f97316', 12);

          // Give blast knockback as progressive additive vector forces bypass speed gates (2x increased power)
          const force = ((1 - dist / bomb.radius) * 16 + 8) * 2;
          ene.knockbackX = (ene.knockbackX ?? 0) + (dx / dist) * force;
          ene.knockbackY = (ene.knockbackY ?? 0) + (dy / dist) * force;

          // Ignite enemy into thermal flames
          ene.burnTimer = 4.0; // Enflammer! 4 seconds of ticking flames

          // Spark extra micro explosion particles off individual enemy
          for (let pIdx = 0; pIdx < 3; pIdx++) {
            s.particles.push({
              x: ene.x,
              y: ene.y,
              vx: (dx / dist) * (3 + Math.random() * 4) + (Math.random() - 0.5) * 2,
              vy: (dy / dist) * (3 + Math.random() * 4) + (Math.random() - 0.5) * 2,
              life: 0,
              maxLife: 15,
              size: 2.5 + Math.random() * 2,
              color: '#ea580c',
              alpha: 0.9,
            });
          }
        }
      });

      // Friendly Fire damage to allies (original high-danger 38% factor restored!)
      s.insects.forEach(ins => {
        const dx = ins.x - bomb.x;
        const dy = ins.y - bomb.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bomb.radius * bomb.radius) {
          const dist = Math.sqrt(dSq) || 1;
          const factor = 1 - (dist / bomb.radius) * 0.35;
          const dmg = Math.round((bomb.damage * 0.38) * factor); // 38% original friendly fire ratio

          if (ins.type === SwarmType.QUEEN) {
            s.queenHp -= dmg;
            ins.flashTimer = 0.25;
            onQueenHp(s.queenHp, s.queenMaxHp);
            spawnFloatingText(s, ins.x, ins.y, `-${dmg} FF`, '#f43f5e', 14);
            logUnitDamage(s, SwarmType.QUEEN, dmg, 'FRIENDLY_FIRE_BOMB');
          } else {
            ins.hp -= dmg;
            ins.flashTimer = 0.25;
            spawnFloatingText(s, ins.x, ins.y, `-${dmg}`, '#ef4444', 10);
            logUnitDamage(s, ins.type, dmg, 'FRIENDLY_FIRE_BOMB');
          }

          // Apply burning state
          ins.burnTimer = 3.0;

          // Push boid back physically (2x increased physical knockback thrust)
          const force = ((1 - dist / bomb.radius) * 9 + 4) * 2;
          ins.knockbackX = (ins.knockbackX ?? 0) + (dx / dist) * force;
          ins.knockbackY = (ins.knockbackY ?? 0) + (dy / dist) * force;
        }
      });

      // Blast open surrounding QR Code walls in radius!
      const cellC = Math.floor(bomb.x / s.qrGrid.cellSize);
      const cellR = Math.floor(bomb.y / s.qrGrid.cellSize);
      const cellRadius = Math.ceil((bomb.radius * 1.15) / s.qrGrid.cellSize);
      for (let r = cellR - cellRadius; r <= cellR + cellRadius; r++) {
        for (let c = cellC - cellRadius; c <= cellC + cellRadius; c++) {
          if (r < 0 || r >= s.qrGrid.rows || c < 0 || c >= s.qrGrid.cols) continue;
          const idx = r * s.qrGrid.cols + c;
          const gridVal = s.qrGrid.grid[idx];
          if (gridVal === 1 || gridVal === 4 || gridVal === 5 || gridVal === 6) { // Block types 1, 4, 5, 6
            const cellCenterY = r * s.qrGrid.cellSize + s.qrGrid.cellSize / 2;
            const cellCenterX = c * s.qrGrid.cellSize + s.qrGrid.cellSize / 2;
            const distSq = (cellCenterX - bomb.x) ** 2 + (cellCenterY - bomb.y) ** 2;
            if (distSq < (bomb.radius * 1.15) ** 2) {
              // Biological explosion damages matrix stone (1.5x damage)
              damageWallCell(s, idx, bomb.damage * 1.5, cellCenterX, cellCenterY);
            }
          }
        }
      }

      // Lay down lingering incendiary thermal pool at blast spot - radius scaled with the spore's upgraded radius!
      s.firePools.push({
        id: `fire-${Date.now()}-${Math.random()}`,
        x: bomb.x,
        y: bomb.y,
        timer: 3.8, // Burns for 3.8 seconds
        maxTimer: 3.8,
        radius: 65 * speedFactor,
        damage: bomb.damage * 0.22, // Ticking thermal damage per second
        color: '#f97316',
      });
    } else {
      activeBombs.push(bomb);
    }
  });
  s.fungalBombs = activeBombs;

  // b. Simulate lingering burning floor fields
  const activeFires: FirePool[] = [];
  s.firePools.forEach(fire => {
    fire.timer -= dt;
    if (fire.timer > 0) {
      activeFires.push(fire);

      // Burn enemies standing inside pool
      s.enemies.forEach(ene => {
        const dSq = (ene.x - fire.x) ** 2 + (ene.y - fire.y) ** 2;
        if (dSq < fire.radius * fire.radius) {
          ene.hp -= fire.damage * dt; // Tick burning
          ene.burnTimer = 1.5; // Ignite lingering state

          if (Math.random() < 0.12) {
            s.particles.push({
              x: ene.x + (Math.random() - 0.5) * ene.size,
              y: ene.y + (Math.random() - 0.5) * ene.size,
              vx: (Math.random() - 0.5) * 0.4,
              vy: -1.0 - Math.random() * 0.5,
              life: 0,
              maxLife: 15,
              size: 2,
              color: '#f97316',
              alpha: 0.9,
            });
          }
        }
      });

      // Friendly fire: burn allies standing inside pool
      s.insects.forEach(ins => {
        const dSq = (ins.x - fire.x) ** 2 + (ins.y - fire.y) ** 2;
        if (dSq < fire.radius * fire.radius) {
          const burnDmg = fire.damage * dt * 0.35; // friendly fire does 35% damage ticks
          if (ins.type === SwarmType.QUEEN) {
            s.queenHp -= burnDmg;
            onQueenHp(s.queenHp, s.queenMaxHp);
          } else {
            ins.hp -= burnDmg;
          }
          ins.burnTimer = 1.5;
        }
      });
    }
  });
  s.firePools = activeFires;
}

/**
 * 13. TICK LINGERING INTERNAL CHARACTER STATES (ACID MELT, THERMAL FIRE BURN) + OASIS HEALS
 */
export function tickStatusTimersAndRegen(
  s: GameState,
  dt: number,
  upgrades: Upgrades,
  onQueenHp: (hp: number, maxHp: number) => void
) {
  // a. Animate status timers on Insects and heal when inside Celestial Water reservoir
  s.insects.forEach(ins => {
    // Keep Queen's hp in insects synchronized in state
    if (ins.type === SwarmType.QUEEN) {
      ins.hp = s.queenHp;
      ins.maxHp = s.queenMaxHp;
    }

    // Sync dynamic upgrade modified maxHp of allies and heal difference
    if (ins.type !== SwarmType.QUEEN) {
      const baseMaxHp = ins.type === SwarmType.SHOTGUN ? 150 : ins.type === SwarmType.SNIPER ? 80 : 100;
      const correctMaxHp = Math.round(baseMaxHp * (1 + (upgrades[ins.type]?.hp ?? 0) * 0.15));
      if (ins.maxHp !== correctMaxHp) {
        const diff = correctMaxHp - ins.maxHp;
        ins.maxHp = correctMaxHp;
        if (diff > 0) {
          ins.hp += diff;
        }
      }
    }

    // Tick burn fire state
    if (ins.burnTimer && ins.burnTimer > 0) {
      ins.burnTimer -= dt;
      // Burning deals 12 HP damage per second
      const burnD = dt * 12;
      if (ins.type === SwarmType.QUEEN) {
        s.queenHp -= burnD;
        onQueenHp(s.queenHp, s.queenMaxHp);
      } else {
        ins.hp -= burnD;
      }
    }

    // Tick healing sparks visual duration
    if (ins.healFeedbackTimer && ins.healFeedbackTimer > 0) {
      ins.healFeedbackTimer -= dt;
    }

    // Decay damage visual flash timer
    if (ins.flashTimer && ins.flashTimer > 0) {
      ins.flashTimer -= dt;
    }

    // Check if insect is inside any celestial healing reservoir (tile type 2)
    let inOasis = false;
    if (s.qrGrid) {
      const col = Math.floor(ins.x / s.qrGrid.cellSize);
      const row = Math.floor(ins.y / s.qrGrid.cellSize);
      if (col >= 0 && col < s.qrGrid.cols && row >= 0 && row < s.qrGrid.rows) {
        const idx = row * s.qrGrid.cols + col;
        if (s.qrGrid.grid[idx] === 2) {
          inOasis = true;
        }
      }
    } else {
      // Fallback to top-left corner
      if (ins.x < 500 && ins.y < 500) {
        inOasis = true;
      }
    }

    if (inOasis) {
      // Rebalanced to 20 base + 20 per level HP per second so unupgraded is tranquil, and upgrades are extremely impactful!
      const healPoints = dt * (20 + (upgrades.general?.oasisHeal ?? 0) * 20); // Recharges 20 base + 20 per level HP per second!
      if (ins.type === SwarmType.QUEEN) {
        if (s.queenHp < s.queenMaxHp) {
          const oldHp = s.queenHp;
          s.queenHp = Math.min(s.queenMaxHp, s.queenHp + healPoints);
          const healGained = Math.round(s.queenHp - oldHp);
          onQueenHp(s.queenHp, s.queenMaxHp);
          ins.healFeedbackTimer = 0.4;
          if (healGained > 0 && Math.random() < 0.1) {
            spawnFloatingText(s, ins.x, ins.y, `+${healGained}`, '#10b981', 13);
          }
        }
      } else {
        if (ins.hp < ins.maxHp) {
          const oldHp = ins.hp;
          ins.hp = Math.min(ins.maxHp, ins.hp + healPoints);
          const healGained = Math.round(ins.hp - oldHp);
          ins.healFeedbackTimer = 0.4;
          if (healGained > 0 && Math.random() < 0.08) {
            spawnFloatingText(s, ins.x, ins.y, `+${healGained}`, '#10b981', 9);
          }
        }
      }
    }
  });

  // Clean and splatter deceased swarms (except Queen)
  const deadAllies = s.insects.filter(i => i.hp <= 0 && i.type !== SwarmType.QUEEN);
  if (deadAllies.length > 0) {
    s.insects = s.insects.filter(i => i.hp > 0 || i.type === SwarmType.QUEEN);

    deadAllies.forEach(da => {
      for (let pi = 0; pi < 10; pi++) {
        s.particles.push({
          x: da.x,
          y: da.y,
          vx: (Math.random() - 0.5) * 3,
          vy: (Math.random() - 0.5) * 3,
          life: 0,
          maxLife: 20,
          size: 2,
          color: SWARM_PROFILES[da.type].color,
          alpha: 0.8,
        });
      }
    });
  }

  // b. Animate chemical status factors on crawler enemies (Acid, Burn)
  s.enemies.forEach(ene => {
    // Decay damage visual flash timer
    if (ene.flashTimer && ene.flashTimer > 0) {
      ene.flashTimer -= dt;
    }

    // Fire burn tick
    if (ene.burnTimer && ene.burnTimer > 0) {
      ene.burnTimer -= dt;
      ene.hp -= dt * 25; // 25 HP damage per second from fire burn!
    }

    // Acid corrosive drip tick
    if (ene.acidTimer && ene.acidTimer > 0) {
      ene.acidTimer -= dt;
      ene.hp -= dt * 15; // 15 HP damage per second from corrosive acid!

      // Emit bubbling green toxic droplets
      if (Math.random() < 0.25) {
        s.particles.push({
          x: ene.x + (Math.random() - 0.5) * ene.size,
          y: ene.y + (Math.random() - 0.5) * ene.size,
          vx: (Math.random() - 0.5) * 0.4,
          vy: -Math.random() * 0.8 - 0.2, // upward floating green gas
          life: 0,
          maxLife: 20,
          size: 1.5 + Math.random() * 2.0,
          color: '#22c55e', // deep toxic emerald
          alpha: 0.9,
        });
      }
    }
  });
}
