/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum SwarmType {
  QUEEN = 'QUEEN',
  SMG = 'SMG',        // Scythe Swarm (Mitraillette)
  SHOTGUN = 'SHOTGUN',  // Carapace Guard (Fusil à pompe)
  SNIPER = 'SNIPER',   // Stinger Elite (Sniper)
  GRENADE = 'GRENADE', // Spore Bomber (Bombs laying Bomberman-style)
}

export enum EnemyType {
  CRAWLER = 'CRAWLER',   // Classic insect, medium speed, low HP
  LOCUST = 'LOCUST',     // Huge tank beetle, slow, high HP
  SPITTER = 'SPITTER',   // Ranged acid bugs
  SPRINTER = 'SPRINTER', // Extremely fast wasps, direct to Queen
  EXPLOSIVE = 'EXPLOSIVE', // Volatile pest that detonates on contact with ANY insect
}

export interface UnitUpgrades {
  hp: number;
  damage: number;
  cooldown: number;
  range: number;
}

export interface GeneralUpgrades {
  queenHp: number;
  queenSpeed: number;
  larvaeCap: number;
  oasisHeal: number;
  queenAttack: number;
}

export interface Upgrades {
  [SwarmType.SMG]: UnitUpgrades;
  [SwarmType.SHOTGUN]: UnitUpgrades;
  [SwarmType.SNIPER]: UnitUpgrades;
  [SwarmType.GRENADE]: UnitUpgrades & { extraBombs: number; explosionRadius: number };
  general: GeneralUpgrades;
  ether?: {
    shield: number;
    parasiticide: number;
    dnaBonus: number;
    magnet: number;
    dashCost: number;
  };
}

export interface Upgrade {
  id: string;
  name: string;
  description: string;
  cost: number;
  level: number;
  maxLevel: number;
  unlocked: boolean;
}

export interface Insect {
  id: string;
  type: SwarmType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  angle: number;
  lastShotTime: number;
  targetEnemyId: string | null;
  inFoliage?: boolean;
  burnTimer?: number; // Fire status over time
  healFeedbackTimer?: number; // To draw healing sparkles
  knockbackX?: number;
  knockbackY?: number;
  dashTimer?: number;
  dashVx?: number;
  dashVy?: number;
  dashCooldown?: number;
  flashTimer?: number; // Flash/squishy bounce visual feedback on damage
}

export interface Enemy {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  speed: number;
  rewardDna: number;
  damage: number; // Attack damage to Queen/Bugs
  size: number;
  color: string;
  lastAttackTime: number;
  rangedCooldown: number;
  inFoliage?: boolean;
  burnTimer?: number; // Fire status duration
  acidTimer?: number; // Acid melt duration
  knockbackX?: number;
  knockbackY?: number;
  flashTimer?: number; // Flash/squishy bounce visual feedback on damage
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  color: string;
  size: number;
  isEnemy: boolean;
  knockback: number;
  splashRadius: number; // 0 if none
  type: SwarmType | 'ENEMY';
  pierceCount?: number; // Remaining pierces
  hitEnemies?: string[]; // Track which enemies were hit to avoid double damage
  lvl?: number; // Upgraded level for physical & visual feedback
  startX?: number;
  startY?: number;
  maxRange?: number;
}

export interface FungalBomb {
  id: string;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  radius: number;
  damage: number;
  isEnemy: boolean;
}

export interface FirePool {
  id: string;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  radius: number;
  damage: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface DnaPoint {
  id: string;
  x: number;
  y: number;
  value: number;
  magnetized: boolean;
  isHealDrop?: boolean;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  vy: number;
  life: number;
  maxLife: number;
}

export type DifficultyType = 'MOYEN' | 'DUR' | 'IMPOSSIBLE';

export interface GameStats {
  score: number;
  wave: number;
  dna: number;
  timeElapsed: number; // in seconds
  enemiesKilled: number;
  gameStatus: 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
  larvae: number;
  maxLarvae: number;
  difficulty?: DifficultyType;
  etherCrystals: number;
  specialBlocksTotal: number;
  specialBlocksRemaining: number;
  hasWonConquest: boolean;
  queenInOasis?: boolean;
  nextWaveTime?: number;
}

// Swarm Profile Configuration
export interface SwarmProfile {
  type: SwarmType;
  name: string;
  shortName: string;
  description: string;
  color: string;
  textColor: string;
  borderColor: string;
  count: number;
  weapon: {
    damage: number;
    range: number;
    cooldown: number; // milliseconds
    speed: number;
    bulletCount: number; // for shotgun
    splashRadius: number; // for grenade
  };
}

export const SWARM_PROFILES: Record<SwarmType, SwarmProfile> = {
  [SwarmType.QUEEN]: {
    type: SwarmType.QUEEN,
    name: 'REINE MÈRE',
    shortName: 'REI',
    description: 'Le coeur du biome. Cible prioritaire des parasites. Très lente, recharge sa vie au bassin d\'eau sacrée.',
    color: '#10b981', // Emerald green
    textColor: 'text-emerald-400',
    borderColor: 'border-emerald-500/30',
    count: 1,
    weapon: {
      damage: 18,
      range: 130,
      cooldown: 700,
      speed: 8.5,
      bulletCount: 1,
      splashRadius: 0,
    },
  },
  [SwarmType.SMG]: {
    type: SwarmType.SMG,
    name: 'MOUCHERONS DARDEURS',
    shortName: 'MCH',
    description: 'Insectes légers mitrailleurs. Cadence de tir frénétique mais dégâts individuels faibles.',
    color: '#06b6d4', // Cyan
    textColor: 'text-cyan-400',
    borderColor: 'border-cyan-500/30',
    count: 12,
    weapon: {
      damage: 4,
      range: 160,
      cooldown: 180,
      speed: 10,
      bulletCount: 1,
      splashRadius: 0,
    },
  },
  [SwarmType.SHOTGUN]: {
    type: SwarmType.SHOTGUN,
    name: 'SCARABÉES CARAPACES',
    shortName: 'SCR',
    description: 'Défenseurs de première ligne. Rafales larges à courte portée repoussant l\'ennemi et infligeant de l\'acide corrosif (Dégâts continus).',
    color: '#f97316', // Orange
    textColor: 'text-orange-400',
    borderColor: 'border-orange-500/30',
    count: 8,
    weapon: {
      damage: 14,
      range: 95,
      cooldown: 950,
      speed: 7.5,
      bulletCount: 6, // shotgun pellets
      splashRadius: 0,
    },
  },
  [SwarmType.SNIPER]: {
    type: SwarmType.SNIPER,
    name: 'MANTES PERÇANTES',
    shortName: 'MNT',
    description: 'Tireurs d\'élite. Portée colossale, balles perforantes pouvant traverser plusieurs vagues, dégâts massifs.',
    color: '#eab308', // Yellow
    textColor: 'text-yellow-400',
    borderColor: 'border-yellow-500/30',
    count: 4,
    weapon: {
      damage: 55,
      range: 380,
      cooldown: 1700,
      speed: 16,
      bulletCount: 1,
      splashRadius: 0,
    },
  },
  [SwarmType.GRENADE]: {
    type: SwarmType.GRENADE,
    name: 'SPORES BOMBARDIERS',
    shortName: 'SPO',
    description: 'Unités de démolition (Bomberman). Déposent des œufs-mines biologiquement instables (Dégâts de zone explosifs + incendiaires). Attention : Feu ami actif !',
    color: '#a855f7', // Purple
    textColor: 'text-purple-400',
    borderColor: 'border-purple-500/30',
    count: 6,
    weapon: {
      damage: 170,
      range: 130,
      cooldown: 2000,
      speed: 5,
      bulletCount: 1,
      splashRadius: 180,
    },
  },
};
