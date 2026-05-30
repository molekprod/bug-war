/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Insect, Enemy, Projectile, SwarmType } from '../../types';

/**
 * Interface representing a generic 2D circular boundary entity for spatial queries
 */
export interface CircularEntity {
  id: string;
  x: number;
  y: number;
  radius: number;
  team: 'allies' | 'enemies';
  ref: Insect | Enemy;
}

/**
 * 2D Spatial Hash Grid for ultra-fast swarm collision detection & flocking neighbors retrieval.
 * Divides the continuous 2D coordinate space into a uniform grid of cell size.
 */
export class SpatialHashGrid {
  private cellSize: number;
  private grid: Map<string, CircularEntity[]>;

  constructor(cellSize = 80) {
    this.cellSize = cellSize;
    this.grid = new Map();
  }

  /**
   * Helper to compute grid coordinates for a position
   */
  private getKey(x: number, y: number): string {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    return `${cx},${cy}`;
  }

  /**
   * Clears the grid
   */
  clear() {
    this.grid.clear();
  }

  /**
   * Insert a batch of circular entities into the grid
   */
  insert(entity: CircularEntity) {
    // Add to cell corresponding to center
    const key = this.getKey(entity.x, entity.y);
    let cell = this.grid.get(key);
    if (!cell) {
      cell = [];
      this.grid.set(key, cell);
    }
    cell.push(entity);

    // If entity overlaps cell borders, also insert into adjacent cells to guarantee no missed collisions
    const left = entity.x - entity.radius;
    const right = entity.x + entity.radius;
    const top = entity.y - entity.radius;
    const bottom = entity.y + entity.radius;

    const cellL = Math.floor(left / this.cellSize);
    const cellR = Math.floor(right / this.cellSize);
    const cellT = Math.floor(top / this.cellSize);
    const cellB = Math.floor(bottom / this.cellSize);

    for (let r = cellT; r <= cellB; r++) {
      for (let c = cellL; c <= cellR; c++) {
        const adjKey = `${c},${r}`;
        if (adjKey !== key) {
          let adjCell = this.grid.get(adjKey);
          if (!adjCell) {
            adjCell = [];
            this.grid.set(adjKey, adjCell);
          }
          adjCell.push(entity);
        }
      }
    }
  }

  /**
   * Retrieves all unique entities in the 9 adjacent grid cells surrounding a position
   */
  queryNearby(x: number, y: number, radius: number, teamFilter?: 'allies' | 'enemies'): CircularEntity[] {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    const result: CircularEntity[] = [];
    const seenIds = new Set<string>();

    const searchCellRadius = Math.ceil(radius / this.cellSize);

    for (let r = cy - searchCellRadius; r <= cy + searchCellRadius; r++) {
      for (let c = cx - searchCellRadius; c <= cx + searchCellRadius; c++) {
        const key = `${c},${r}`;
        const cell = this.grid.get(key);
        if (cell) {
          for (let i = 0; i < cell.length; i++) {
            const ent = cell[i];
            if (!seenIds.has(ent.id)) {
              if (!teamFilter || ent.team === teamFilter) {
                seenIds.add(ent.id);
                result.push(ent);
              }
            }
          }
        }
      }
    }

    return result;
  }
}

/**
 * 11. WALL SLIDING VECTOR COLLISION RESOLUTION FOR ALL CHARACTERS
 */
export function resolveWallCollisions(
  entity: { x: number; y: number; vx: number; vy: number },
  radius: number,
  qrGrid: { cols: number; rows: number; cellSize: number; grid: number[] },
  isEnemy?: boolean
) {
  const { cols, rows, cellSize, grid } = qrGrid;
  const col = Math.floor(entity.x / cellSize);
  const row = Math.floor(entity.y / cellSize);

  // Checks 3x3 block cells around the entity
  for (let r = row - 1; r <= row + 1; r++) {
    for (let c = col - 1; c <= col + 1; c++) {
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      const cellType = grid[r * cols + c];
      
      // Enemies/Allies treat both type 1 (Wall), type 4 (Ether blocks), type 5/6 (TNT/Nitro), and type 2 (Celestial water, enemy only) as solid structures.
      const isSolid = cellType === 1 || cellType === 4 || cellType === 5 || cellType === 6 || (isEnemy && cellType === 2);
      if (isSolid) {
        const cellLeft = c * cellSize;
        const cellRight = cellLeft + cellSize;
        const cellTop = r * cellSize;
        const cellBottom = cellTop + cellSize;

        // Find the absolute nearest point on wall box to target
        const closestX = Math.max(cellLeft, Math.min(entity.x, cellRight));
        const closestY = Math.max(cellTop, Math.min(entity.y, cellBottom));

        const dx = entity.x - closestX;
        const dy = entity.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq) || 0.1;
          const overlap = radius - dist;

          // Repell target outside box
          entity.x += (dx / dist) * overlap;
          entity.y += (dy / dist) * overlap;

          // Bounce/slide velocity slightly
          if (Math.abs(dx) > Math.abs(dy)) {
            entity.vx *= -0.22;
          } else {
            entity.vy *= -0.22;
          }
        }
      }
    }
  }
}
